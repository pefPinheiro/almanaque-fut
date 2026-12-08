import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { clearAuthCookie, requireAuth, setAuthCookie, signToken } from '../lib/auth';
import { logActivity } from '../lib/audit';
import {
  checkSupabaseEmailConfirmed,
  ensureSupabaseUserForRecovery,
  resendSupabaseConfirmationEmail,
  sendSupabaseConfirmationEmail,
  sendSupabasePasswordResetEmail,
  verifySupabaseAccessToken,
} from '../lib/supabaseAuth';

const router = Router();

const registerSchema = z
  .object({
    name: z.string().min(2, 'Nome muito curto').max(60),
    username: z
      .string()
      .min(3, 'Usuário deve ter pelo menos 3 caracteres')
      .max(24)
      .regex(/^[a-zA-Z0-9_]+$/, 'Use apenas letras, números e underline no usuário'),
    email: z.string().email('E-mail inválido'),
    confirmEmail: z.string().email('Confirmação de e-mail inválida'),
    password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
    confirmPassword: z.string().min(6, 'Confirme sua senha'),
    clubName: z.string().min(2).max(40).optional(),
  })
  .refine((d) => d.email.toLowerCase().trim() === d.confirmEmail.toLowerCase().trim(), {
    message: 'Os e-mails informados não coincidem.',
    path: ['confirmEmail'],
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'As senhas informadas não coincidem.',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().min(3),
  password: z.string().min(1),
});

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos' });
    }

    const { name, username, email, password, clubName } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsername = username.toLowerCase().trim();

    const exists = await prisma.user.findFirst({
      where: { OR: [{ email: normalizedEmail }, { username: normalizedUsername }] },
    });
    if (exists) {
      return res.status(409).json({
        error:
          exists.email === normalizedEmail
            ? 'Este e-mail já está cadastrado.'
            : 'Este nome de usuário já está em uso.',
      });
    }

    const config = await prisma.siteConfig.findUnique({ where: { id: 1 } });
    const initialCoins = config?.initialCoins ?? 500;
    const passwordHash = await bcrypt.hash(password, 10);

    const safeClub = (clubName?.trim() || `EC ${name.split(' ')[0]}`).slice(0, 36);
    const clubTag = safeClub.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'FUT';

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: name.trim(),
          username: normalizedUsername,
          email: normalizedEmail,
          passwordHash,
          role: 'USER',
          status: 'ACTIVE',
          emailVerified: false,
          coins: initialCoins,
          lastLoginAt: null,
          loginCount: 0,
          team: {
            create: {
              clubName: safeClub,
              clubTag,
              shieldCode: 'classic',
              jerseyCode: 'vertical-stripes',
              primaryColor: config?.primaryColor || '#0E7C3A',
              secondaryColor: config?.secondaryColor || '#F9C80E',
              accentColor: '#111315',
              visualConfigJson: JSON.stringify({
                shieldPattern: 'vertical-stripes',
                shieldIcon: 'ball',
                stars: 1,
                borderStyle: 'ink',
                motto: '',
              }),
            },
          },
          coinTransactions: {
            create: {
              amount: initialCoins,
              type: 'SIGNUP',
              description: `Bônus inicial de cadastro (${config?.currencyName || 'FUT'})`,
            },
          },
        },
        include: { team: true },
      });

      const starterPack = await tx.packType.findFirst({
        where: { active: true },
        orderBy: { price: 'asc' },
      });
      if (starterPack) {
        await tx.userPack.create({
          data: { userId: created.id, packTypeId: starterPack.id, quantity: 1 },
        });
      }
      return created;
    });

    await logActivity(req, user.id, 'REGISTER', `Nova conta cadastrada (+${initialCoins} ${config?.currencySymbol || 'FUT'}) — aguardando confirmação de e-mail`);

    const reqOrigin =
      (typeof req.headers.origin === 'string' && req.headers.origin) ||
      (req.headers.host ? `${req.protocol}://${req.headers.host}` : undefined);

    const supa = await sendSupabaseConfirmationEmail(normalizedEmail, password, reqOrigin);

    return res.status(201).json({
      requiresEmailConfirmation: true,
      email: user.email,
      emailSent: supa.sent,
      message: supa.sent
        ? 'Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme antes de fazer login.'
        : supa.error || 'Conta criada! Confirme seu e-mail para liberar o acesso.',
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Erro interno ao criar conta.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Informe e-mail/usuário e senha.' });
    }

    const identifier = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { username: identifier }] },
      include: { team: true },
    });

    if (!user) return res.status(401).json({ error: 'Credenciais inválidas.' });
    if (user.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Esta conta está suspensa pela administração do canal.' });
    }

    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas.' });

    if (!user.emailVerified) {
      const confirmedInSupabase = await checkSupabaseEmailConfirmed(user.email, parsed.data.password);
      if (confirmedInSupabase) {
        await prisma.user.update({
          where: { id: user.id },
          data: { emailVerified: true },
        });
      } else {
        return res.status(403).json({
          error: 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada ou pasta de spam.',
          needsEmailConfirmation: true,
          email: user.email,
        });
      }
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), loginCount: { increment: 1 } },
    });

    await logActivity(req, user.id, 'LOGIN', `Login realizado (${user.role})`);

    const token = signToken(user.id, user.role);
    setAuthCookie(res, token);

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        coins: user.coins,
        team: user.team,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Erro interno ao autenticar.' });
  }
});

router.post('/resend-confirmation', async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ error: 'Informe o e-mail cadastrado.' });
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: 'Nenhuma conta encontrada com este e-mail.' });
    }
    if (user.emailVerified) {
      return res.json({ alreadyVerified: true, message: 'Este e-mail já está confirmado. Você já pode entrar!' });
    }

    const reqOrigin =
      (typeof req.headers.origin === 'string' && req.headers.origin) ||
      (req.headers.host ? `${req.protocol}://${req.headers.host}` : undefined);

    const supa = await resendSupabaseConfirmationEmail(email, reqOrigin);
    if (!supa.sent) {
      return res.status(400).json({ error: supa.error || 'Não foi possível reenviar o e-mail.' });
    }

    return res.json({ ok: true, message: 'E-mail de confirmação reenviado! Verifique sua caixa de entrada e spam.' });
  } catch (err) {
    console.error('Resend confirmation error:', err);
    return res.status(500).json({ error: 'Erro ao reenviar e-mail de confirmação.' });
  }
});

router.post('/confirm-token', async (req, res) => {
  try {
    const accessToken = String(req.body?.accessToken || '').trim();
    if (!accessToken) {
      return res.status(400).json({ error: 'Token de confirmação ausente.' });
    }
    const confirmedEmail = await verifySupabaseAccessToken(accessToken);
    if (!confirmedEmail) {
      return res.status(400).json({ error: 'Link de confirmação inválido ou expirado.' });
    }

    await prisma.user.updateMany({
      where: { email: confirmedEmail },
      data: { emailVerified: true },
    });

    return res.json({ ok: true, email: confirmedEmail, message: 'E-mail confirmado com sucesso! Já pode entrar.' });
  } catch (err) {
    console.error('Confirm token error:', err);
    return res.status(500).json({ error: 'Erro ao validar confirmação de e-mail.' });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Informe um e-mail válido.' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.json({
        ok: true,
        message: 'Se o e-mail estiver cadastrado, enviaremos um link de recuperação em instantes.',
      });
    }

    const reqOrigin =
      (typeof req.headers.origin === 'string' && req.headers.origin) ||
      (req.headers.host ? `${req.protocol}://${req.headers.host}` : undefined);

    // Ensure legacy/seeded users also exist in Supabase Auth before sending recovery link
    await ensureSupabaseUserForRecovery(user.email, `Tmp#${Date.now()}!Fut`);
    const supa = await sendSupabasePasswordResetEmail(user.email, reqOrigin);

    if (!supa.sent) {
      return res.status(400).json({
        error: supa.error || 'Não foi possível enviar o e-mail de recuperação.',
      });
    }

    return res.json({
      ok: true,
      message:
        'Enviamos um link de recuperação para o seu e-mail. Verifique sua caixa de entrada e spam.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Erro ao solicitar recuperação de senha.' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { accessToken, newPassword, confirmNewPassword } = req.body as {
      accessToken?: string;
      newPassword?: string;
      confirmNewPassword?: string;
    };

    if (!accessToken) {
      return res.status(400).json({ error: 'Token de recuperação ausente ou expirado.' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }
    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ error: 'As senhas informadas não coincidem.' });
    }

    const email = await verifySupabaseAccessToken(String(accessToken));
    if (!email) {
      return res.status(400).json({ error: 'Link de recuperação inválido ou expirado.' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, emailVerified: true },
    });

    await logActivity(req, user.id, 'LOGIN', 'Senha redefinida via link de recuperação');

    return res.json({ ok: true, message: 'Senha redefinida com sucesso! Já pode entrar.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Erro ao redefinir senha.' });
  }
});

router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
      confirmNewPassword?: string;
    };

    if (!currentPassword) {
      return res.status(400).json({ error: 'Informe sua senha atual.' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
    }
    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ error: 'A confirmação da nova senha não coincide.' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });

    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Senha atual incorreta.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await logActivity(req, user.id, 'LOGIN', 'Senha alterada pelo usuário logado');

    return res.json({ ok: true, message: 'Senha alterada com sucesso!' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Erro ao alterar senha.' });
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
        coins: true,
        createdAt: true,
        team: true,
        coinTransactions: { orderBy: { createdAt: 'desc' }, take: 15 },
      },
    });

    if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });

    const [unopenedPacksAgg, pendingTradesCount, uniqueStickersCount] = await Promise.all([
      prisma.userPack.aggregate({ where: { userId: user.id, quantity: { gt: 0 } }, _sum: { quantity: true } }),
      prisma.tradeOffer.count({ where: { recipientId: user.id, status: 'PENDING' } }),
      prisma.userSticker.count({ where: { userId: user.id, quantity: { gt: 0 } } }),
    ]);

    return res.json({
      user: {
        ...user,
        unopenedPacksCount: unopenedPacksAgg._sum.quantity ?? 0,
        pendingTradesCount,
        uniqueStickersCount,
      },
    });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Erro ao carregar perfil.' });
  }
});

export default router;
