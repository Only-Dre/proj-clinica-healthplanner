# Decisões arquiteturais

Registro curto das decisões que moldam o projeto: o contexto, o que escolhemos e o que isso
custa. Quando uma decisão mudar, acrescente uma nova entrada em vez de apagar a antiga.

> A partir da DA-14, cada decisão fica em um arquivo próprio em [`decisoes/`](decisoes/README.md).

---

## DA-01 — Expo gerenciado, rodando no Expo Go

**Contexto:** a squad precisa testar em celulares físicos durante as aulas, sem configurar
Android Studio/Xcode em cada máquina.
**Decisão:** Expo no fluxo gerenciado (sem pastas `android/` e `ios/`), rodando no Expo Go
durante o desenvolvimento e EAS Build para o APK. Atualizado para o **SDK 58**.
**Consequência:** só podemos usar bibliotecas suportadas pelo Expo Go. O Expo Go das lojas
só abre projetos da mesma versão de SDK, então o SDK do projeto precisa acompanhar o app.

## DA-02 — Navegação em pilha única, estado local nas telas

**Contexto:** poucas telas, fluxo linear (login → menu → área → formulário).
**Decisão:** um único `createStackNavigator` em `App.js`. Cada tela busca os próprios dados ao
ganhar foco (`useFocusEffect`) e guarda em `useState`. Sem Redux/Context.
**Consequência:** simples de entender; o custo é buscar a lista de novo sempre que se volta a
uma tela, e não há cache compartilhado entre telas.

## DA-03 — Camada de serviços entre telas e rede/recursos nativos

**Contexto:** token, timeout e tratamento de 401 estavam se repetindo em cada tela.
**Decisão:** toda chamada de rede ou recurso nativo passa por `src/services/`. `api.js`
centraliza token, timeout de 8 s, mensagens de erro em português e expiração de sessão.
**Consequência:** trocar a API (ex.: pelo backend Spring) exige mudar só os serviços.

## DA-04 — Dois servidores mock durante o desenvolvimento

**Contexto:** as aulas forneceram `auth-api.js` (login + médicos + pacientes) e o
`json-server` (consultas) em momentos diferentes.
**Decisão:** manter os dois: porta 3001 para autenticação e cadastros, porta 3000 para
consultas. O backend Spring (`back/`) evolui em paralelo, ainda sem ligação com o app.
**Consequência:** três processos para subir; médicos e pacientes somem ao reiniciar o
`auth-api.js` (memória), enquanto consultas persistem em `db_clinica.json`.

## DA-05 — Sessão local com desbloqueio biométrico

**Contexto:** pedir senha toda vez é lento na recepção, mas a API não tem login biométrico.
**Decisão:** o token do login fica salvo no aparelho; a biometria só libera o uso desse token
salvo. Se o servidor recusar o token (401), o app apaga e volta ao login.
**Consequência:** a biometria protege o acesso ao aparelho, não a conta. O token fica no
`expo-secure-store` (ver `services/cofre.js`); só no navegador ele continua no `localStorage`.

## DA-06 — Lembretes como notificações locais

**Contexto:** push exige servidor de envio e credenciais das lojas, ainda indisponíveis.
**Decisão:** o lembrete é agendado no próprio aparelho (`expo-notifications`) ao salvar a
consulta; o ID da notificação fica gravado na consulta para poder cancelar/substituir.
Importamos os módulos internos de `expo-notifications/build/*` para evitar o aviso de push do
Expo Go.
**Consequência:** o lembrete só existe no aparelho que agendou. Os imports internos podem
quebrar em uma atualização da biblioteca — conferir a cada upgrade de SDK.

## DA-07 — Alertas compatíveis com o navegador (`utils/alerta.js`)

**Contexto:** `Alert.alert` não faz nada no react-native-web; no navegador nenhuma mensagem
aparecia e os botões de confirmação nunca respondiam.
**Decisão:** todas as telas usam `alerta()`, que chama `Alert` no celular e
`window.alert`/`window.confirm` no navegador.
**Consequência:** no navegador, alertas com três ou mais botões ficam reduzidos a
confirmar/cancelar.

## DA-08 — Configuração em `app.config.js` e variáveis de ambiente

**Contexto:** o APK não tem como descobrir o IP do computador, e endereços/chaves não devem
ser fixados no código.
**Decisão:** `app.json` foi trocado por `app.config.js`. Endereços vêm de `EXPO_PUBLIC_*`
(lidos no app) e dados de build de variáveis comuns (`EAS_PROJECT_ID`). Nomes em
`.env.example`; valores no `.env` local (ignorado pelo Git) ou nas variáveis do EAS.
**Consequência:** `EXPO_PUBLIC_*` fica visível dentro do APK, então só serve para endereços.
Segredos futuros (mapas, SMS) devem ficar como variáveis secretas do EAS.

## DA-09 — HTTP liberado no APK (temporário)

**Contexto:** os servidores de teste não têm HTTPS, e o Android bloqueia HTTP em apps de
release.
**Decisão:** `usesCleartextTraffic: true` via `expo-build-properties`.
**Consequência:** dados trafegam sem criptografia. Deve ser removido assim que a API tiver
HTTPS.

## DA-10 — Permissões mínimas

**Contexto:** bibliotecas adicionam permissões que o app não usa (armazenamento, microfone,
sobreposição de tela, galeria, localização "sempre").
**Decisão:** bloquear explicitamente em `app.config.js` tudo que não tem uso no código.
**Consequência:** se um dia o app escolher foto da galeria ou usar localização em segundo
plano, essas permissões precisam ser liberadas de novo, com justificativa no README.

## DA-11 — App ligado ao backend Spring (substitui DA-04)

**Contexto:** com dois mocks, cadastros sumiam ao reiniciar o `auth-api.js`, o token nunca
expirava e consultas/especialidades/horários ficavam sem login.
**Decisão:** o backend Spring (`back/`) passa a atender todas as rotas na porta 3002, com o
mesmo contrato dos mocks (campos, `{ "erro": ... }`, perfis em minúsculo). Dados em H2 no
arquivo `back/data/`, login com JWT de 1 h e logout que revoga o token. `consultas.js` usa o
`request` de `api.js`, então todas as chamadas levam o token. As regras de horário e de
conflito de consulta são conferidas também na API.
**Consequência:** um processo a menos e dados que sobrevivem a reinícios. Exige JDK 25 na
máquina. H2 serve para desenvolvimento; para publicar, trocar por um banco servidor
(PostgreSQL/MySQL) mudando só `application.properties` e o driver no `pom.xml`.

## DA-12 — Perfis de recepção, médico e paciente, com permissões na API

**Contexto:** os perfis viam as mesmas telas e a API aceitava qualquer ação de qualquer
usuário logado. O paciente não tinha acesso, e o médico via todos os pacientes.
**Decisão:** o usuário fica ligado ao cadastro (`medicoId`/`pacienteId`). O `SecurityConfig`
libera leitura a todos os perfis e deixa criar, editar e cancelar só com a recepção (o médico
pode mudar o próprio preço); os controllers filtram o que médico e paciente recebem. O app mostra
um menu por perfil, mas a regra vale mesmo para quem chamar a API direto. Cancelar uma consulta
passa a mudar o status para `cancelada` em vez de apagar, para o histórico ficar completo, e a
consulta guarda o valor do médico no momento em que foi marcada.
**Consequência:** "Meus pacientes" e "Minhas consultas" saem da mesma API sem regra no app.
Consultas canceladas ocupam espaço no banco e precisam ser filtradas nas listas de trabalho.
Os botões de acesso rápido do login são só para testes e devem sair antes da publicação.

## DA-13 — Médico decide os horários e remarca; paciente pede e a recepção responde

**Contexto:** o médico precisava decidir a própria agenda, e o paciente, pedir consultas, sem
tirar da recepção o controle de quem é marcado.
**Decisão:** o médico altera só os próprios horários. Toda mudança de horário recalcula, no
servidor, as consultas futuras do médico: as que ficaram fora do atendimento recebem
`precisaRemarcar` e só podem ser remarcadas pelo médico para dentro do novo atendimento
(`PUT /consultas/{id}/remarcar`). O paciente cria um **pedido** (`/pedidos`), que só vira
consulta quando a recepção aceita, com as mesmas regras do agendamento; recusar exige motivo.
O paciente vê só as horas ocupadas do médico (`/medicos/{id}/horarios-ocupados`), não as
consultas de outros pacientes. As regras de agenda foram reunidas em `AgendaService`.
**Consequência:** a remarcação é obrigatória na prática (aviso no menu até resolver), mas não
bloqueia o médico de usar o app. Não há aviso fora do app (push/SMS automático) quando um pedido
é respondido ou uma consulta é remarcada, e o lembrete local do aparelho da recepção não
acompanha a remarcação.
