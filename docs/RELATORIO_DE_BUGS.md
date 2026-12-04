# Relatório de bugs (Aula 14)

Bugs encontrados durante o desenvolvimento, com passos para reproduzir na versão em que
existiam. Os corrigidos apontam o commit da correção e o teste que impede a volta do bug,
quando existe. Os abertos são limitações conhecidas.

## Corrigidos

### BUG-01 — No navegador nenhuma mensagem aparecia e as confirmações não respondiam

- **Onde:** todas as telas, versão web (`npx expo start --web`).
- **Passos:** 1. Abrir o app no navegador. 2. Entrar e abrir Médicos. 3. Tocar em excluir um
  médico.
- **Esperado:** pedir confirmação e excluir.
- **Obtido:** nada acontecia. `Alert.alert` é uma função vazia no react-native-web, então o
  alerta não aparecia e o callback do botão nunca era chamado.
- **Correção:** `utils/alerta.js` usa `window.confirm`/`alert` no navegador (DA-07). Commit
  `cbe6fa6`.
- **Teste:** e2e `smoke-web.js` ("exclusão de médico pede confirmação e remove").

### BUG-02 — Erro ao salvar paciente aparecia duas vezes

- **Onde:** Cadastro de paciente.
- **Passos:** 1. Parar a API. 2. Abrir Pacientes → novo paciente. 3. Preencher e salvar.
- **Esperado:** um aviso de erro.
- **Obtido:** dois alertas seguidos com a mesma mensagem.
- **Correção:** a tela de cadastro deixou de repetir o alerta que o `PacienteForm` já mostra. Commit
  `cbe6fa6`.
- **Teste:** e2e `smoke-web.js` ("erro ao salvar paciente aparece uma única vez", com falha
  simulada do servidor).

### BUG-03 — Cadastro de médico criava duplicados

- **Onde:** Cadastro de médico.
- **Passos:** 1. Novo médico. 2. Preencher e tocar em Salvar. 3. Tocar em Salvar de novo.
- **Esperado:** voltar para a lista depois de salvar.
- **Obtido:** a tela continuava aberta e cada toque criava outro médico.
- **Correção:** volta para a lista após salvar. Commit `cbe6fa6`.
- **Teste:** e2e `smoke-web.js` ("cadastro de médico mostra sucesso e volta para a lista").

### BUG-04 — Build de release quebrava ao abrir

- **Onde:** `config/BaseURL.js`, APK de release.
- **Passos:** 1. Gerar um build de release (`__DEV__ === false`). 2. Abrir o app.
- **Esperado:** app abre e usa a URL de produção.
- **Obtido:** `ReferenceError`: `PROD_URL` era usada sem ser definida.
- **Correção:** `PROD_URL` definida. Commit `cbe6fa6`.

### BUG-05 — Botões escondidos atrás da barra de navegação do Android

- **Onde:** formulários e listas, Android com SDK 58.
- **Passos:** 1. Abrir o app no Expo Go do SDK 58 em um Android com botões na tela. 2. Abrir
  Cadastro de médico.
- **Esperado:** botões Salvar/Cancelar visíveis.
- **Obtido:** os botões ficavam embaixo dos botões do sistema. O SDK 58 desenha atrás das
  barras (edge-to-edge) e as telas usavam espaçamento fixo.
- **Correção:** `SafeAreaProvider` e `SafeAreaView` do `react-native-safe-area-context`, com
  `insets.bottom` nos rodapés. Commit `e2d0644`.

### BUG-06 — Campo do formulário perdia o texto a cada letra

- **Onde:** formulários de médico e paciente.
- **Passos:** 1. Novo médico. 2. Digitar o nome.
- **Esperado:** o texto acumula.
- **Obtido:** o campo era recriado a cada renderização e perdia o foco/texto.
- **Correção:** `useCallback`/`useMemo` nos campos (commit `f642de8`) e props desestruturadas
  corretamente no `ValidatedInput` (commit `ae5544e`).

### BUG-07 — Médico entrava sem ver a própria agenda

- **Onde:** API, `/login` do perfil médico.
- **Passos:** 1. Com a API no ar, criar o cadastro do médico com o mesmo e-mail do usuário
  dele. 2. Entrar como esse médico sem reiniciar a API. 3. Abrir Minha agenda.
- **Esperado:** a agenda do próprio médico.
- **Obtido:** `medicoId` vazio, porque o vínculo só era feito quando a API subia.
- **Correção:** o `/login` procura o cadastro pelo e-mail e grava o vínculo. Commit `952ae34`.
- **Teste:** `PerfisTest.loginLigaOMedicoAoCadastroCriadoDepoisDoUsuario`.

### BUG-08 — Lembrete tocava na data antiga depois de uma remarcação

- **Onde:** lembrete local, aparelho da recepção.
- **Passos:** 1. Recepção agenda consulta com lembrete. 2. O médico muda os horários e remarca
  a consulta no aparelho dele. 3. Esperar o horário antigo no aparelho da recepção.
- **Esperado:** lembrete no novo horário.
- **Obtido:** o lembrete tocava no horário antigo; ele só existe no aparelho que agendou.
- **Correção:** `sincronizarLembretes` reagenda ao abrir Consultas (DA-16). Branch
  `feat/lembrete-acompanha-remarcacao`.
- **Teste:** `test:falhas` ("consulta remarcada em outro aparelho: lembrete reagendado com o
  mesmo ID").

## Abertos

### BUG-09 — Token encerrado volta a valer se a API reiniciar

- **Passos:** 1. Entrar. 2. Tocar em Sair. 3. Reiniciar a API. 4. Repetir uma chamada com o
  token antigo (ex.: `GET /medicos` com o mesmo `Authorization`).
- **Esperado:** 401.
- **Obtido:** 200 até o token completar 1 h; a lista de tokens revogados fica só na memória.
- **Contorno:** o app apaga o token do aparelho ao sair. Correção prevista: guardar os tokens
  revogados no banco.

### BUG-10 — Ícone do app aparece distorcido

- **Passos:** 1. Gerar o APK. 2. Ver o ícone na tela inicial.
- **Esperado:** ícone proporcional.
- **Obtido:** `icon.png` e `adaptive-icon.png` têm 113×129 (não são quadrados) e aparecem
  esticados. Apontado também pelo `expo-doctor`.
- **Correção prevista:** exportar os ícones em 1024×1024.

### BUG-11 — Lembretes criados antes da DA-16 não acompanham a remarcação

- **Passos:** 1. Ter um lembrete agendado por uma versão anterior. 2. Remarcar a consulta.
  3. Abrir Consultas.
- **Obtido:** o lembrete antigo não é reagendado, porque não guarda data e hora (só é apagado
  se a consulta for cancelada).
- **Contorno:** editar e salvar a consulta de novo na tela de agendamento.
