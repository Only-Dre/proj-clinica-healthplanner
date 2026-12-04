import * as LocalAuthentication from 'expo-local-authentication';

// Biometria do aparelho (Aula 06). Só desbloqueia a sessão já salva no cofre;
// não autentica na API (DA-05). Nenhuma função lança erro.

// { disponivel: true } ou { disponivel: false, motivo }
export const verificarBiometria = async () => {
  try {
    if (!(await LocalAuthentication.hasHardwareAsync())) {
      return { disponivel: false, motivo: 'Este aparelho não possui sensor biométrico.' };
    }
    if (!(await LocalAuthentication.isEnrolledAsync())) {
      return { disponivel: false, motivo: 'Este aparelho não possui biometria cadastrada.' };
    }
    return { disponivel: true };
  } catch {
    return { disponivel: false, motivo: 'Não foi possível verificar a biometria deste aparelho.' };
  }
};

const CANCELAMENTOS = ['user_cancel', 'system_cancel', 'app_cancel'];

// { ok: true }, { ok: false, cancelado: true } (o usuário escolheu a senha)
// ou { ok: false, cancelado: false } (digital não reconhecida, bloqueio, erro)
export const autenticarComBiometria = async () => {
  try {
    const resultado = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Desbloquear a sessão salva do HealthPlanner',
      cancelLabel: 'Entrar com e-mail e senha',
      disableDeviceFallback: true,
    });
    if (resultado.success) return { ok: true };
    return { ok: false, cancelado: CANCELAMENTOS.includes(resultado.error) };
  } catch {
    return { ok: false, cancelado: false };
  }
};
