# HealthPlanner — Sistema de Agendamento para Clínica Médica

> Projeto integrador da Unidade Curricular **Aplicações Mobile**, construído ao longo de 16 aulas.

**Squad:** André Luiz Rodrigues Fernandes, Edson Henrique Abreu de Souza, Gustavo dos Santos Oliveira
**Curso:** Superior de Tecnologia em Análise e Desenvolvimento de Sistemas — Turma STADS
**Professor:** Prof. Dr. Maurício Falvo

> **Última revisão do código:** 10/12/2026.
>
> Correções recentes: Splash ativa na inicialização, oferta imediata de biometria após o primeiro login,
> acesso rápido restrito a builds de desenvolvimento e documentação alinhada ao estado atual do projeto.

Documentos complementares:

- [Manual de uso](docs/MANUAL_DE_USO.md) — para quem usa o app na clínica, sem termos técnicos.
- [Matriz de consolidação](docs/MATRIZ_DE_CONSOLIDACAO.md) — cada recurso, como falha, como é testado e quem responde por ele.
- [Relatório de bugs](docs/RELATORIO_DE_BUGS.md) — bugs corrigidos e abertos, com passos de reprodução.
- [Decisões arquiteturais](docs/DECISOES_ARQUITETURAIS.md) e [registros de decisão](docs/decisoes/README.md) — por que o projeto é como é.
- [Apresentação da Atividade Desafiadora](#apresentação-da-atividade-desafiadora-aulas-01-a-14) — Matriz de Contribuições, roteiro dos 10 minutos e pendências declaradas.

---

## Sobre o desafio

Este projeto é a resposta à Situação de Aprendizagem Desafiadora da unidade curricular:
criar a aplicação mobile de um sistema de agendamento de consultas para uma clínica
médica, atendendo pacientes e médicos com um aplicativo que vai além do CRUD básico.

O aplicativo consome a API RESTful da clínica (cadastro de pacientes, médicos,
especialidades, horários, agendamento e cancelamento de consultas — toda a comunicação
deve ocorrer via HTTPS por lidar com dados sensíveis de pacientes) e integra:

- **Recursos nativos do dispositivo:** câmera, Bluetooth, GPS e biometria.
- **Recursos de plataforma:** notificações locais/push, mapas, SMS e processamento em
  segundo plano (background), com uso de multithread para não travar a interface.
- **Web Services de terceiros:** notificação push, gateway de SMS e provedor de mapas.

**Situação atual:** o app usa o backend Spring Boot da pasta `back/` (porta 3002), que cobre
login, médicos, pacientes, especialidades, horários e consultas, com banco H2 em arquivo. A
comunicação ainda é **HTTP**; HTTPS fica para a publicação da API.
Veja [Limitações conhecidas](#limitações-conhecidas).

## Funcionalidades

Checklist dos entregáveis previstos na Situação de Aprendizagem Desafiadora do Plano de
Ensino.

- [ ] Protótipo wireframe das interfaces da aplicação (Figma) — não versionado neste repositório
- [x] Projeto do aplicativo configurado e versionado no Git
- [x] Cadastro de foto de perfil (paciente e médico) via câmera do dispositivo — *a foto fica
      no aparelho; só o caminho local vai para o servidor*
- [x] Login com biometria implementado para médico/recepção — *desbloqueia a sessão salva no
      aparelho; o primeiro acesso é por e-mail e senha*
- [x] Geolocalização (GPS) com cálculo de distância/tempo até a clínica — *em primeiro plano,
      distância em linha reta e tempo a pé*
- [ ] Importação de sinais vitais de um periférico via Bluetooth antes da consulta
- [x] Implementação das interfaces de listagem (leitura) para pacientes, médicos,
      especialidades e horários, consumindo a API RESTful do backend Spring (`back/`)
- [x] Operações de escrita (cadastro/edição/exclusão) para pacientes, médicos,
      especialidades e horários
- [ ] Integração inicial com os endpoints de usuários e login, via HTTPS — *parcial: login
      integrado, mas em HTTP*
- [x] Identificação dos recursos que dependem de Web Services de terceiros — ver
      [Web Services de terceiros](#web-services-de-terceiros)
- [x] Notificação local/push como lembrete de consulta agendada — *local; push não
      implementado*
- [ ] Processamento multithread para tarefas pesadas não travarem a interface
- [ ] Sincronização da agenda em segundo plano (tarefa/serviço background)
- [x] Mapa exibindo a localização da clínica dentro do aplicativo — *Google Maps no celular,
      OpenStreetMap no navegador*
- [x] Confirmação/cancelamento de consulta enviado por SMS — *por dois caminhos: pelo
      servidor (gateway de SMS **simulado**, `POST /sms`) ou pelo app de mensagens do aparelho*
- [x] Funcionalidade de agendamento de consultas (paciente) — *feito pela recepção; o paciente
      acompanha as próprias consultas e o histórico em **Minhas consultas***
- [x] Funcionalidade de listagem das consultas agendadas
- [x] Funcionalidade de cancelamento de consulta
- [x] Funcionalidade de visualização de agenda para o médico
- [x] Aplicação com testes end-to-end rodando com sucesso — *teste no navegador; ver
      [Testes](#testes)*
- [x] Documentação do sistema — guia do usuário e técnica
- [ ] Build de produção gerado e documentação dos passos de publicação nas lojas (App
      Store/Google Play) — *passos documentados; build ainda não gerado*
- [ ] Versão final do aplicativo pronta para apresentação

## Telas principais

| Tela | Funcionalidade | Navega para |
|---|---|---|
| Login | Entrada por e-mail e senha, oferta de ativação da biometria após o primeiro login ou desbloqueio da sessão já salva; botões de acesso rápido por perfil somente em modo desenvolvimento | Menu |
| Menu | Saudação com o nome do usuário, cartões conforme o perfil e botão **Sair** no cabeçalho | Recepção: Médicos, Pacientes, Consultas, Pedidos de consulta, Agenda do médico, Especialidades, Horários, Localização. Médico: Minha agenda, Meus horários, Remarcar consultas, Meus pacientes, Valor da consulta, Localização. Paciente: Minhas consultas, Pedir consulta, Localização. Aviso no topo quando há consultas a remarcar (médico) ou pedidos pendentes (recepção). Login (ao sair) |
| Médicos (listagem) | Lista em ordem alfabética com foto ou iniciais, pesquisa por nome/especialidade, detalhes ao tocar, editar e excluir | Cadastro/Edição de Médico |
| Cadastro/Edição de Médico | Formulário com foto opcional pela câmera e endereço preenchido pelo CEP | Médicos |
| Pacientes (listagem) | Lista, pesquisa por nome/CPF, histórico, editar e excluir. Para o médico ("Meus pacientes"): só quem ele atende, sem editar | Cadastro/Edição de Paciente, Histórico |
| Cadastro/Edição de Paciente | Formulário com foto opcional pela câmera | Pacientes |
| Consultas (listagem) | Consultas ordenadas por data, editar e cancelar | Cadastro/Edição de Consulta |
| Cadastro/Edição de Consulta | Escolha de paciente e médico, dia (até 1 ano à frente) e horário por toque; agenda o lembrete escolhido e oferece SMS de confirmação | Consultas |
| Agenda do médico | Horários da semana e próximas consultas por dia; o perfil `medico` vê a própria agenda, a recepção escolhe o médico | — |
| Minhas consultas / Histórico | Pedidos (aguardando, recusado com motivo), próximas consultas (inclusive "A remarcar") e histórico (realizadas e canceladas) com médico, especialidade, data, hora e valor; o paciente vê as dele, médico e recepção abrem o de um paciente | — |
| Pedir consulta | O paciente escolhe médico, dia e horário livre dentro do atendimento, com observação; o pedido espera a recepção | Minhas consultas |
| Pedidos de consulta | A recepção aceita (cria a consulta) ou recusa com motivo os pedidos dos pacientes | — |
| Remarcar consultas | O médico escolhe novo dia e horário, dentro do próprio atendimento, para as consultas que ficaram fora dos horários depois de uma mudança | — |
| Valor da consulta | O médico define o preço da própria consulta | — |
| Especialidades | Lista, cadastro, renomear e excluir; o formulário de médico usa esta lista | — |
| Horários de atendimento | Horários semanais por médico, com validação de formato e de conflito. O médico ("Meus horários") vê e altera só os dele; depois de cada mudança, o app avisa as consultas que precisam ser remarcadas | Remarcar consultas |
| SMS enviados | Caixa de saída do gateway de SMS simulado (só a recepção) | — |
| Localização | Mapa da clínica, botão de rota no app de mapas, distância em linha reta e tempo a pé | — |
| Splash | Tela de abertura com o logo; restaura a sessão salva ou abre o Login | — |

## Tecnologias

- [React Native](https://reactnative.dev/) 0.88 com [Expo](https://expo.dev/) **SDK 58**
- React Navigation (`@react-navigation/native`, `@react-navigation/stack`)
- `expo-image-picker` (câmera), `expo-local-authentication` (biometria), `expo-location`
  (GPS), `expo-notifications` (lembretes), `expo-splash-screen`, `expo-build-properties`
- `react-native-safe-area-context` (área segura das barras do sistema)
- `@expo/vector-icons` (ícones Ionicons), `expo-sms` (SMS pelo app de mensagens),
  `react-native-maps` (mapa da clínica)
- `expo-secure-store` (token de sessão no cofre do aparelho)
- `@react-native-async-storage/async-storage` (dados do usuário logado, que não são segredo)
- `@react-native-picker/picker` (seleção de especialidade, médico e paciente)
- API: Spring Boot 4.1 / Java 25 (`back/`), com Spring Security + JWT (jjwt), Spring Data JPA e H2
- Mocks antigos, fora de uso: Node puro (`front/servidor/auth-api.js`) e `json-server` (`front/db_clinica.json`)
- ViaCEP (consulta de endereço por CEP)
- `playwright-core` (teste end-to-end) e `node --test` (testes unitários das regras de agenda)

### Web Services de terceiros

| Serviço | Situação | Uso |
|---|---|---|
| ViaCEP | ✅ Integrado (HTTPS) | Preencher endereço do médico pelo CEP |
| Notificação push (Expo Push / FCM / APNs) | ❌ Pendente (estado "push indisponível" mostrado no formulário de consulta) | Lembretes enviados pelo servidor |
| SMS pelo app de mensagens do aparelho (`expo-sms`) | ✅ Integrado | Confirmação/cancelamento de consulta; o usuário toca em enviar |
| Gateway de SMS (envio pelo servidor, `POST /sms`) | 🟡 Simulado | Confirmação/cancelamento sem o usuário tocar em enviar. A mensagem fica na caixa de saída da API e não chega a um celular; trocar por um gateway real muda só o `SmsController` |
| Provedor de mapas (Google Maps / Apple Maps) | ✅ Integrado | Mapa da clínica no celular; no APK Android exige `GOOGLE_MAPS_API_KEY` |
| OpenStreetMap | ✅ Integrado | Mapa da clínica na versão web |

## Pré-requisitos

- [Node.js](https://nodejs.org/) **22.13+ ou 24.3+** (exigência do Expo SDK 58)
- npm
- [Expo Go](https://expo.dev/go) **compatível com o SDK 58** instalado no celular físico,
  **ou** um emulador Android/iOS configurado
- Git
- Para o teste end-to-end: Google Chrome
- Para a API (`back/`): JDK 25

## Instalação e configuração

```bash
git clone https://github.com/Only-Dre/proj-clinica-healthplanner.git
cd proj-clinica-healthplanner/front
npm install
```

### Variáveis de configuração

Os nomes estão em [`front/.env.example`](front/.env.example). Para usar, copie para
`front/.env` e preencha; o `.env` é ignorado pelo Git e **nenhum valor é versionado**.

| Nome | Usada em | Obrigatória | Descrição |
|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | `src/config/BaseURL.js` | No APK, sim. No Expo Go, não. | URL base da API (todas as rotas). Se vazia, usa o IP do Expo na porta 3002. |
| `EAS_PROJECT_ID` | `app.config.js` | Só para builds EAS | ID do projeto no EAS, gerado por `eas init`. |
| `GOOGLE_MAPS_API_KEY` | `app.config.js` | Só no APK Android | Chave do Google Maps para o mapa da clínica. **Secreta:** cadastre no EAS, não no `.env.example`. No Expo Go não é necessária. |
| `CHROME_PATH` | `e2e/smoke-web.js` | Não | Caminho do Chrome para o teste e2e (padrão: instalação do Chrome no Windows). |
| `APP_URL` | `e2e/smoke-web.js` | Não | Endereço do app web no teste e2e (padrão: porta 8081 local). |
| `REACT_NATIVE_PACKAGER_HOSTNAME` | Expo CLI | Não | Força o IP anunciado ao Expo Go (ver [Como executar](#como-executar)). |

> ⚠️ Variáveis com prefixo `EXPO_PUBLIC_` são copiadas **para dentro do app instalado** e
> podem ser lidas por qualquer pessoa que tenha o APK. Use-as só para endereços, nunca para
> senhas ou chaves.

A única chave secreta é a do Google Maps (`GOOGLE_MAPS_API_KEY`), usada só no APK Android.
Ela deve ser cadastrada como variável secreta do EAS, e não no `.env.example`:

```bash
npx eas-cli env:create --name GOOGLE_MAPS_API_KEY --visibility secret --environment preview --environment production
```

A configuração do Expo fica em [`front/app.config.js`](front/app.config.js) (e não em
`app.json`), justamente para poder ler essas variáveis.

### Por que `localhost` não funciona no celular

`localhost` (127.0.0.1) significa "esta própria máquina". Rodando no celular, `localhost:3002`
aponta para o **celular**, onde não há servidor nenhum — por isso o app precisa do **IP do
computador na rede** (ex.: `192.168.0.10:3002`).

O app descobre esse IP sozinho: o Expo informa o endereço do computador em
`Constants.expoConfig.hostUri` (ex.: `192.168.0.10:8081`), e `src/config/BaseURL.js` troca só
a porta. Isso só funciona com o Expo rodando; no APK não existe `hostUri`, então é preciso
definir `EXPO_PUBLIC_API_URL`.

No navegador e no emulador iOS, `localhost` funciona porque app e servidores estão na mesma
máquina. No emulador Android, o computador é `10.0.2.2`.

### Subindo a API

Precisa do **JDK 25**. Em um terminal, na pasta `back`:

```bash
./mvnw spring-boot:run      # Git Bash / Linux / macOS
.\mvnw.cmd spring-boot:run  # PowerShell
```

A API sobe em `http://0.0.0.0:3002`. Na primeira vez, cria o banco na pasta `data/` de onde
foi iniciada (`back/data/` pelo `mvnw`; `data/` na raiz do repositório quando iniciada pela
IDE) e o preenche com os mesmos dados de exemplo dos mocks antigos. Para voltar aos dados
iniciais, pare a API e apague essa pasta.

O esquema do banco é criado pelas migrations Flyway em
`back/src/main/resources/db/migration` (o Hibernate não altera tabelas). Bancos criados antes
das migrations recebem *baseline* na V1 e seguem a partir da V2, sem perder dados.

Rotas (todas exigem `Authorization: Bearer <token>`, exceto `/login` e `/logout`; sem token,
`401`). Erros, sempre sem stack trace: regra de negócio das consultas → `400 { "mensagem": "..." }`;
validação de campos → `400 [ { "campo", "mensagem" } ]`; id inexistente → `404`; demais →
`{ "erro": "mensagem" }`. Qualquer perfil logado faz `GET`, mas o médico só
recebe os próprios pacientes e consultas, e o paciente só os dele. Criar, editar e cancelar é
da recepção, com as exceções da tabela (horários e remarcação do médico, pedidos do paciente);
os outros casos recebem `403`:

| Rota | Métodos | Observação |
|---|---|---|
| `/login` | `POST` | `{ email, senha }` → `{ token, usuario: { id, nome, email, perfil, medicoId, pacienteId } }`; token JWT válido por 1 h |
| `/logout` | `POST` | Revoga o token enviado; sempre `204` |
| `/perfil` | `GET` | Usuário do token |
| `/medicos`, `/pacientes` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | `DELETE` é exclusão lógica (`ativo: false`): some da lista e não recebe consultas, mas fica no histórico. Recusada (`409`) se houver consulta de hoje em diante |
| `/medicos/{id}/valor-consulta` | `PUT` | `{ valorConsulta }`; o próprio médico ou a recepção |
| `/especialidades` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Em ordem alfabética; nome repetido → `409` |
| `/horarios` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Mesmas regras de `utils/horarios.js`; sobreposição → `409`. Recepção ou o próprio médico. Toda mudança marca `precisaRemarcar` nas consultas futuras do médico que ficaram fora do atendimento |
| `/medicos/{id}/horarios-ocupados?data=` | `GET` | Só as horas ocupadas do médico no dia (sem dados de pacientes), para o pedido do paciente |
| `/consultas` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Em ordem de data/hora; só datas futuras; médico ou paciente já ocupado no horário → `409`. `GET ?pacienteId=` filtra o histórico de um paciente. `DELETE` cancela (status `cancelada`) e mantém no histórico; a consulta guarda o valor do médico ao ser marcada. `PUT /{id}/remarcar` `{ data, hora }`: o médico remarca uma consulta com `precisaRemarcar`, para dentro do próprio atendimento |
| `/sms` | `GET`, `POST` | Gateway de SMS **simulado**, só a recepção. `POST { telefone, mensagem }` → `202` com status `enviado (simulado)`; `GET` lista a caixa de saída (em memória). Com `SMS_GATEWAY_DISPONIVEL=false` responde `503`, para simular o gateway fora do ar |
| `/pedidos` | `GET`, `POST`, `DELETE /{id}`, `POST /{id}/aceitar`, `POST /{id}/recusar` | Paciente pede (dia e horário dentro do atendimento e livres) ou desiste enquanto pendente; recepção aceita (cria a consulta) ou recusa com `{ motivoRecusa }` |

#### Consultas

- **`POST /consultas`** `{ "idPaciente": 1, "idMedico": 2, "data": "2027-02-17T10:00" }` →
  `201 Created`, header `Location: /consultas/{id}` e a consulta criada. `idMedico` é opcional:
  sem ele, a API sorteia um médico ativo e livre na data/hora (opcionalmente de uma
  `"especialidade"`). O app também pode mandar `pacienteId`/`medicoId` e `data` + `hora` separadas.
- **Regras** (cada uma é uma classe em `back/.../service/validacao/agendamento`, injetadas como
  lista no `AgendaDeConsultas`): segunda a sábado, das 07:00 às 19:00; duração fixa de 1 h
  (última consulta às 18:00); antecedência mínima de 30 min e máxima de 1 ano; paciente e
  médico ativos; uma consulta por paciente por dia; médico sem outra consulta sobreposta.
  Valem também na edição, na remarcação e no aceite de pedido.
- **`DELETE /consultas/{id}`** `{ "motivo": "PACIENTE_DESISTIU" | "MEDICO_CANCELOU" | "OUTROS" }`
  → `204`. Motivo obrigatório; só com 24 h de antecedência. A consulta fica no histórico com
  `status: "cancelada"`, `cancelada: true` e o `motivoCancelamento`.
- **`GET /consultas`** paginado (`?page=0&size=10&sort=...`, padrão por data/hora):
  `{ "content": [ { id, pacienteId, pacienteNome, medicoId, medicoNome, dataHora, data, hora, status, cancelada, motivoCancelamento, ... } ], "page": { size, number, totalElements, totalPages } }`.
  `?pacienteId=` filtra o histórico de um paciente.

Os mocks antigos continuam no repositório (`node servidor/auth-api.js` na porta 3001 e
`npm run mock-api` na 3000), mas o app não os usa mais: ele fala só com a API Spring na 3002.

### Servidores e portas

| Serviço | Comando (em `front/`) | Porta | Para quê |
|---|---|---|---|
| Expo / Metro | `npx expo start --go --lan` | 8081 | Entrega o código do app ao Expo Go e ao navegador |
| API (Spring Boot) | `./mvnw spring-boot:run` (em `back/`) | 3002 | Todas as rotas da tabela acima |

A API escuta em `0.0.0.0` para aceitar conexões do celular. No Windows, o firewall precisa
permitir o Java na porta 3002 e o Node.js na 8081; com a rede marcada como **Pública**, ele
bloqueia por padrão.

### Credenciais de teste

Criadas pela API no banco vazio (`back/.../config/DadosIniciais.java`, somente para
desenvolvimento; a senha fica gravada com BCrypt):

| Perfil | E-mail | Senha |
|---|---|---|
| Recepção (`recepcao`) | `recepcao@clinica.com` | `clinica123` |
| Médico (`medico`) | `joao@clinica.com` | `medico123` |
| Paciente (`paciente`) | `lucas@exemplo.com` | `paciente123` |

Os três aparecem como botões de **acesso rápido** somente em builds de desenvolvimento (`__DEV__`).
Eles não são exibidos em builds de produção. O médico e o paciente ficam ligados ao cadastro com o
mesmo e-mail (João de Oliveira e Lucas Pereira): a ligação é feita ao subir a API e conferida de novo a cada login.

## Como executar

Com a API da seção anterior no ar, abra outro terminal em `front`:

```bash
npx expo start --go --lan
```

Escaneie o QR Code com o app Expo Go (Android) ou com a câmera (iPhone), ou pressione `a`/`i`
no terminal para abrir em um emulador Android/iOS. Celular e computador precisam estar na
**mesma rede**.

**Se o computador tiver mais de uma placa de rede** (VirtualBox, VPN, Docker), o Expo pode
anunciar o IP errado e o celular não conecta. Force o IP da rede Wi-Fi/cabo:

```bash
# Git Bash / Linux / macOS
REACT_NATIVE_PACKAGER_HOSTNAME=SEU_IP npx expo start --go --lan
```

```powershell
# PowerShell
$env:REACT_NATIVE_PACKAGER_HOSTNAME="SEU_IP"; npx expo start --go --lan
```

Para descobrir o IP: `ipconfig` (Windows) ou `ip addr` (Linux/macOS).

Para rodar no **navegador**: `npx expo start --web`.

## Estrutura de pastas

```
proj-clinica-healthplanner/
├── README.md                    ← este arquivo
├── docs/
│   ├── MANUAL_DE_USO.md         ← manual para o usuário final
│   ├── MATRIZ_DE_CONSOLIDACAO.md ← recurso × service × falha × teste × responsável
│   ├── RELATORIO_DE_BUGS.md     ← bugs com passos de reprodução
│   ├── decisoes/                ← um registro de decisão por arquivo (DA-14 em diante)
│   └── DECISOES_ARQUITETURAIS.md
├── back/                        ← API Spring Boot (porta 3002, banco H2 em back/data/)
│   └── src/main/java/br/com/healthplanner/back/
│       ├── auth/                ← login com JWT: AuthController (/login, /logout, /perfil),
│       │                          AuthService, JwtUtil, JwtFilter, TokensRevogados,
│       │                          SecurityConfig (rotas protegidas e CORS) e DTOs
│       ├── controller/          ← Medico, Paciente, Especialidade, Horario, Consulta, Pedido
│       │                          e Sms (gateway de SMS simulado)
│       ├── model/               ← entidades JPA (mesmos campos que o app envia)
│       ├── repository/          ← repositórios Spring Data
│       ├── exception/           ← ErroHandler ({ "erro": ... }) e Validacao
│       └── config/              ← DadosIniciais (dados de exemplo no banco vazio)
└── front/                       ← app Expo
    ├── App.js                   ← navegação (stack): Login → Menu → telas
    ├── app.config.js            ← configuração do Expo (permissões, plugins, versionCode)
    ├── eas.json                 ← perfis de build (preview = APK, production = AAB)
    ├── .env.example             ← nomes das variáveis de ambiente
    ├── db_clinica.json          ← dados do json-server antigo (não usado pelo app)
    ├── servidor/auth-api.js     ← API mock antiga de login, médicos e pacientes (Node puro)
    ├── e2e/smoke-web.js         ← teste end-to-end no navegador
    ├── assets/                  ← ícones e imagens
    └── src/
        ├── theme.js             ← cores, espaçamentos, raios e sombra usados em todas as telas
        ├── components/          ← Botao, CampoTexto, CampoBusca, Avatar, LinhaInfo, Estados
        │                          (carregando/erro/vazio), Formulario (seção e rodapé),
        │                          FotoPerfil, MapaClinica (.web.js no navegador), BotaoMenu,
        │                          MedicoForm, PacienteForm, SeletorData, SeletorHora,
        │                          SeletorAtendimento e Selo
        ├── config/              ← BaseURL.js (URL da API) e clinica.js (endereço e rota)
        ├── hooks/useStorage.js  ← leitura/gravação local (AsyncStorage / localStorage)
        ├── screens/             ← uma pasta por tela: Login, Menu, Medico (com Valor da
        │                          consulta), Paciente, Consulta, Historico, Pedido,
        │                          Remarcacao, Agenda,
        │                          Especialidade, Horario, Localizacao, Splash
        ├── services/            ← acesso a dados e recursos nativos (tabela abaixo)
        └── utils/               ← alerta.js (celular e navegador), agenda.js, horarios.js,
                                   datas.js e moeda.js (regras puras, com testes *.test.mjs)
```

## Camada de serviços

As telas e componentes não chamam `fetch` nem APIs nativas (câmera, biometria, GPS,
notificações, SMS, cofre) diretamente: passam pelos arquivos de `front/src/services/`. Os
services devolvem o resultado (inclusive "permissão negada") e a tela decide a mensagem.

| Arquivo | Responsabilidade |
|---|---|
| `api.js` | Toda chamada à API da porta 3002: login, logout, CRUD de médicos e pacientes. Envia o token salvo, aplica timeout de 8 s, converte erros em mensagens em português e, em `401`, apaga o token e sinaliza sessão expirada (`sessaoExpirou`, `irParaLogin`). |
| `cofre.js` | Guarda, lê e apaga o token de sessão no `expo-secure-store` (no navegador, `localStorage`). Usado por `api.js` e pelo login. |
| `consultas.js` | CRUD de consultas, especialidades e horários na mesma API, pelo `request` de `api.js` (token, timeout e 401). |
| `sms.js` | Pergunta se quer avisar o paciente e oferece os dois caminhos: **pelo servidor** (gateway simulado, `POST /sms`) ou pelo **app de mensagens** do aparelho (quando existe). Se o gateway falhar, oferece o app de mensagens. Também lista a caixa de saída (`GET /sms`). |
| `httpExterno.js` | Único cliente para serviços de terceiros: exige HTTPS, nunca envia o token da clínica, timeout de 8 s e mensagens em português (DA-14). |
| `cep.js` | Consulta o ViaCEP pelo `httpExterno.js` e devolve logradouro, cidade e UF. |
| `camera.js` | Pede a permissão e abre a câmera para a foto de perfil. Devolve `ok`, `cancelada`, `negada` ou `erro`; a tela escolhe a mensagem. |
| `biometria.js` | Confere se o aparelho tem sensor e digital cadastrada e pede a biometria. Cancelar devolve `cancelado` (saída por senha). |
| `localizacao.js` | Pede permissão de localização em primeiro plano e lê a posição atual. |
| `notificacoes.js` | Verifica se o aparelho consegue agendar lembretes, cria o canal Android, pede permissão, agenda o lembrete com a antecedência escolhida (ou na hora da consulta, se ela já tiver passado) e cancela lembretes. `sincronizarLembretes` reagenda (mesmo ID) ou apaga os lembretes deste aparelho quando a consulta foi remarcada ou cancelada em outro aparelho; roda ao abrir Consultas. `situacaoPush` diz por que o push está indisponível, e o formulário mostra o motivo. Não funciona no navegador. |

Apoio fora de `services/`: `config/BaseURL.js` (URL da API), `hooks/useStorage.js`
(armazenamento local com fallback em memória) e `utils/alerta.js` (`Alert` no celular,
`window.alert`/`confirm` no navegador).

## Decisões arquiteturais

Registradas em [docs/DECISOES_ARQUITETURAIS.md](docs/DECISOES_ARQUITETURAIS.md): Expo
gerenciado no Expo Go, navegação em pilha com estado local, camada de serviços, dois servidores
mock (substituídos pela API Spring na DA-11), sessão local com biometria, lembretes locais,
alertas compatíveis com o navegador, `app.config.js` com variáveis de ambiente, HTTP liberado
no APK, permissões mínimas, perfis com permissões conferidas na API (DA-12) e remarcação pelo
médico e pedidos de consulta do paciente (DA-13). A partir da DA-14, cada decisão tem um
arquivo próprio em [docs/decisoes/](docs/decisoes/README.md).

## Permissões necessárias

Declaradas em `front/app.config.js`. Cada uma tem uso real no código:

| Recurso | Quando é solicitado | Comportamento se negado |
|---|---|---|
| Câmera | Ao tocar em adicionar/alterar foto no formulário de médico ou de paciente | Explica a recusa e, se bloqueada, oferece abrir os ajustes; a foto é opcional e o cadastro continua |
| Biometria | Após o primeiro login por senha, oferece ativar a biometria; depois, o botão aparece ao voltar ao Login se houver sessão salva e biometria cadastrada | Login por e-mail e senha continua disponível |
| Localização (GPS) | Ao abrir a tela Localização; somente em primeiro plano | Mantém o endereço da clínica na tela; se não puder perguntar de novo, oferece abrir os ajustes |
| SMS | Não pede permissão: pelo servidor quem envia é a API; pelo app de mensagens, o usuário | Se o gateway falhar, o app oferece o app de mensagens |
| Mapa | Não pede permissão própria; mostra a posição do usuário só se a localização já foi liberada | O mapa continua mostrando a clínica |
| Bluetooth | Não implementado | Não é solicitado |
| Notificações | Ao agendar ou editar uma consulta | A consulta é salva sem lembrete, com aviso na tela |

Justificativa técnica de cada permissão declarada:

| Permissão | Plataforma | Justificativa |
|---|---|---|
| `CAMERA` / `NSCameraUsageDescription` | Android/iOS | Foto de perfil do médico e do paciente (`services/camera.js`, usado por `FotoPerfil.js`) |
| `USE_BIOMETRIC`, `USE_FINGERPRINT` / `NSFaceIDUsageDescription` | Android/iOS | Desbloquear a sessão salva (`services/biometria.js`, usado por `LoginScreen.js`); `USE_FINGERPRINT` atende Android 8 e anteriores |
| `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` / `NSLocationWhenInUseUsageDescription` | Android/iOS | Distância até a clínica, só com o app aberto (`services/localizacao.js`) |
| `POST_NOTIFICATIONS` | Android 13+ | Lembrete de consulta (`services/notificacoes.js`) |
| `RECEIVE_BOOT_COMPLETED`, `VIBRATE` | Android | Adicionadas por `expo-notifications`: reagendar lembretes após reiniciar o aparelho e vibrar ao notificar |
| `INTERNET` | Android | Comunicação com a API, com o ViaCEP e com o Google Maps |

Bloqueadas de propósito (bibliotecas adicionam, o app não usa): `READ_EXTERNAL_STORAGE`,
`WRITE_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW`, `RECORD_AUDIO`; no iOS, galeria de fotos e
localização "sempre".

## Testes

```bash
# em front/ — com a API no ar e o Expo rodando para web (npx expo start --web)
npm run test:e2e
```

```bash
# em front/ — não precisa de servidor nem de celular
npm test              # tudo: regras de agenda + cenários de falha dos periféricos
npm run test:unit     # só as regras de agenda (src/utils)
npm run test:falhas   # só os cenários de falha (testes/falhas-perifericos.test.mjs)
```

```bash
# em back/
./mvnw test
```

| Comando | O que cobre |
|---|---|
| `npm run test:e2e` | Teste end-to-end no navegador (Chrome real via `playwright-core`): login; cadastro de médico mostra sucesso e volta para a lista; exclusão de médico pede confirmação e remove; erro ao salvar paciente aparece uma única vez (com falha simulada do servidor); botão Sair encerra a sessão e apaga o token. |
| `npm test` | Roda `test:unit` e `test:falhas` juntos. **56 de 56.** |
| `npm run test:falhas` | Cenários de falha dos periféricos e serviços, com dublês de `react-native` e `expo-*` (`testes/dubles.mjs`, carregados por `testes/ganchos-de-modulos.mjs`): câmera com permissão negada (bloqueada ou não), cancelada e quebrada; biometria sem sensor, sem digital, com erro, cancelada (saída por senha) e bloqueada; GPS negado e desligado; notificações bloqueadas, módulo ausente, permissão negada ao agendar, lembrete reagendado após remarcação, apagado após cancelamento e falha ao listar; push indisponível no Expo Go; cofre nativo com erro; API desligada, sem resposta (timeout) e 401; ViaCEP sem resposta, fora do ar, sem token e só HTTPS; SMS com gateway fora do ar (com e senza app de mensagens) e paciente sem telefone. **29 de 29.** |
| `npm run test:unit` | Regras puras com `node --test`: validação de horários (formato, fim depois do início, conflito no mesmo dia), montagem da agenda do médico (filtro, ordem, agrupamento por dia, sem canceladas), situação da consulta (inclusive "A remarcar") e separação próximas/histórico, situação do pedido, valores em reais e seletores de data/hora (dias da semana, virada de mês/ano, grade de horários do médico, só atendimento, horários ocupados com e sem id, cancelados e passados). |
| `./mvnw test` | Sobe a API em porta aleatória com banco em memória. `AuthControllerTest`: login válido/inválido, perfil em minúsculo, 401 sem token, `/perfil` e logout revogando o token. `CrudControllerTest`: CRUD de médico e paciente, campos obrigatórios, conflito de consulta e de horário, consulta no passado, limite de 1 ano, exclusão bloqueada por consulta futura e especialidade duplicada. `PerfisTest`: médico só vê os próprios pacientes e consultas, paciente só as dele, médico e paciente recebem `403` ao alterar, cancelamento fica no histórico e libera o horário, preço definido pelo médico e guardado na consulta, vínculo do login ao cadastro feito no próprio login. `RemarcacaoPedidosTest`: médico só altera os próprios horários, consulta fora do novo horário fica a remarcar, remarcação só dentro do atendimento e só quando pendente; pedido do paciente dentro do atendimento, sem repetir horário, aceito pela recepção (vira consulta) ou recusado com motivo, desistência. `SmsGatewayTest` e `SmsGatewayForaDoArTest`: envio pela recepção aparece na caixa de saída, telefone e mensagem inválidos, só a recepção usa o gateway, gateway fora do ar responde `503` com mensagem. **27 de 27.** |

O e2e cria e apaga um médico de verdade na API. Capturas de tela das falhas ficam em
`front/e2e/resultados/`. Última execução: **5 de 5 passos passaram** (Google Chrome, contra a
API Spring); `npm run test:unit`: **27 de 27**.

**O que a suíte NÃO cobre:**

- Nada roda em Android ou iOS: os cenários de falha usam dublês dos módulos nativos. O
  comportamento real de câmera, biometria, GPS, notificações e o layout com as barras do sistema
  só foi testado à mão.
- Telas de consultas, agenda do médico, especialidades, horários, localização/mapa, edição de
  paciente e busca por CEP (verificadas à mão no navegador).
- SMS e mapa nativo: só testados na versão web, onde o SMS é pulado e o mapa é o OpenStreetMap.
- Testes unitários só cobrem as regras de agenda e horários; as telas não têm testes de componente.
- Não roda em CI; depende do Chrome instalado na máquina.

## Build de produção e publicação

Perfis em [`front/eas.json`](front/eas.json):

| Perfil | Gera | Uso |
|---|---|---|
| `preview` | APK | Instalar direto no celular para testes e apresentação |
| `production` | AAB | Envio ao Google Play |

Passos (na pasta `front`, com uma conta Expo):

```bash
npx eas-cli login
npx eas-cli init          # gera o ID do projeto: guarde-o em EAS_PROJECT_ID
npx eas-cli env:create --name EXPO_PUBLIC_API_URL --value http://IP_DO_NOTEBOOK:3002 --visibility plaintext --environment preview
npx eas-cli build --profile preview --platform android
```

Publicação no Google Play (quando houver API em HTTPS e conta de desenvolvedor):

```bash
npx eas-cli build --profile production --platform android
npx eas-cli submit --profile production --platform android
```

**`version` × `versionCode`:** `version` (ex.: `1.0.0`) é o número que o usuário vê na loja;
`versionCode` (Android) e `buildNumber` (iOS) são inteiros internos que **precisam aumentar a
cada envio** — o Google Play recusa um envio com `versionCode` já usado. Ambos ficam no início
de `app.config.js`. Pacote Android: `com.onlydre.app_clinica`.

**Situação do build:** nenhum build EAS foi disparado ainda. Quando for, registre aqui:

| Data | Perfil | Resultado | Causa (se falhou) | APK testado em aparelho? |
|---|---|---|---|---|
| — | — | — | — | — |

### Publicação da API no Render

O [`render.yaml`](render.yaml) descreve a API (imagem Docker de [`back/Dockerfile`](back/Dockerfile),
perfil `prod`) e um PostgreSQL gratuito. No painel do Render: **New → Blueprint**, escolha
este repositório e confirme. O Render cria o banco, gera o `JWT_SECRET`, roda as migrations e
publica a API em `https://healthplanner-api.onrender.com` (ou o nome livre que ele atribuir),
já com HTTPS. Depois, aponte o app para essa URL em `EXPO_PUBLIC_API_URL`.

No plano gratuito a API "dorme" após 15 min sem uso (a primeira requisição demora ~1 min) e o
banco gratuito expira em 30 dias.

## Limitações conhecidas

**Segurança e dados**

- A comunicação com a API **usa HTTP, sem criptografia**. O APK libera HTTP de propósito
  (`usesCleartextTraffic` em `app.config.js`) para alcançar os servidores de teste. Isso não
  é aceitável com dados reais de pacientes.
- No celular, o token fica no `expo-secure-store` (Keystore/Keychain, criptografado pelo
  sistema). No navegador não há cofre: ele fica no `localStorage`. A chave que assina os
  tokens (`jwt.secret`) está fixa em `application.properties`; em produção deve vir de uma
  variável de ambiente.
- O token vale 1 h. Depois disso o app volta ao login (não há renovação automática).
- A lista de tokens encerrados pelo **Sair** fica na memória da API: se ela reiniciar, um token
  encerrado volta a valer até completar 1 h. Se o Sair for usado sem rede, o token só deixa de
  valer quando expirar.
- A biometria apenas desbloqueia a sessão salva no aparelho; ela não autentica na API.

**Funcionalidades**

- O paciente pede consulta, mas só a recepção marca de fato (aceitando o pedido), remarca e
  cancela. O médico decide os próprios horários e remarca as consultas que ficaram fora deles;
  outras mudanças de consulta são da recepção.
- O paciente não é avisado fora do app quando o pedido é respondido ou a consulta é remarcada:
  ele vê em Minhas consultas. O lembrete local da recepção acompanha a remarcação feita pelo
  médico, mas só quando a lista de Consultas é aberta nesse aparelho (não há tarefa periódica).
- Os botões de acesso rápido do login existem apenas no modo de desenvolvimento (`__DEV__`); builds
  de produção não os exibem. Continuam sendo apenas contas de teste.
- O login do médico e do paciente é ligado ao cadastro pelo e-mail; não há tela para criar
  novos logins de médico ou paciente.
- Não implementados: Bluetooth, push, sincronização em segundo plano e multithread.
- O gateway de SMS é **simulado**: a mensagem enviada pelo servidor fica só na caixa de saída da
  API (some ao reiniciar) e não chega ao celular do paciente. O envio real é pelo app de mensagens.
- A agenda do médico liga o usuário ao cadastro de médico pelo e-mail; sem médico com o mesmo
  e-mail, ela mostra o seletor de médico como para a recepção.
- Os horários de atendimento não bloqueiam o agendamento feito pela recepção: ela ainda pode
  marcar fora deles. Pedidos do paciente e remarcações do médico só aceitam horários dentro do
  atendimento.
- As coordenadas da clínica são fictícias (centro de São Carlos - SP). A distância é em linha
  reta e o tempo é estimado a pé.
- A foto de médicos e pacientes fica só no aparelho (caminho local); a imagem não é enviada
  para a API, e em outro aparelho aparecem as iniciais do nome.
- O dia da consulta é escolhido mês a mês, até 1 ano à frente (a API recusa datas além
  disso), e o horário numa grade de 30 em 30 minutos. A API recusa duas consultas do mesmo
  médico (ou do mesmo paciente) na mesma data e hora, mas não considera a duração da consulta.

**Ambiente**

- Celular e computador precisam estar na mesma rede, e o firewall precisa liberar as portas
  8081 e 3002. Redes que isolam aparelhos (comum em Wi-Fi de escola) impedem o uso; o
  contorno é usar o celular como roteador.
- No navegador não há lembretes, câmera, biometria nem app de mensagens (o SMS só sai pelo
  gateway simulado); o mapa é o do OpenStreetMap.
- Os ícones `icon.png` e `adaptive-icon.png` não são quadrados (113×129) e aparecem distorcidos.

**APK × Expo Go**

| | Expo Go | APK (`preview`) |
|---|---|---|
| Endereço da API | Descoberto sozinho pelo IP do Expo | Fixado no build por `EXPO_PUBLIC_*`; se o IP do notebook mudar, precisa de novo build |
| Atualização do código | Na hora, ao salvar | Só com novo build |
| Nome e ícone das notificações | Aparecem como "Expo Go" | Aparecem como "HealthPlanner" |
| Permissões | Pedidas em nome do Expo Go | Pedidas em nome do HealthPlanner, com os textos do `app.config.js` |
| Versão do SDK | Precisa ser o Expo Go do SDK 58 | Independe do Expo Go |
| HTTP sem criptografia | Permitido | Permitido só por causa do `usesCleartextTraffic` |

## Apresentação da Atividade Desafiadora (Aulas 01 a 14)

Fechamento das Aulas 01 a 14: 10 minutos, app rodando ao vivo e cada integrante mostrando o
que construiu. Documentação, build de produção e publicação ficam fora deste recorte.

### Matriz de Contribuições

Levantada do histórico da `main` em 10/12/2026 (`git shortlog -sn --no-merges main` e merges de
Pull Request). Cada integrante commitou com duas identidades (conta pessoal e conta do
laboratório/SENAI); os números abaixo já somam as duas.

| Integrante | Aulas / recursos sob sua responsabilidade | Telas, services e arquivos principais | Evidências (commits, PRs, merges) | O que demonstra |
|---|---|---|---|---|
| **André Luiz Rodrigues Fernandes** (`Only-Dre`) | Aulas 01–02 (repositório e esqueleto do back), 04 (cliente HTTP e autenticação), 06 (GPS) e 08 (primeira versão dos lembretes); regras de agendamento e cancelamento na API | `services/api.js`, `config/BaseURL.js`, `services/localizacao.js`, `screens/Localizacao/LocalizacaoScreen.js`, `services/notificacoes.js` (versão inicial), `back/.../service/validacao/`, migrations Flyway, `render.yaml` | 12 commits; 8 PRs (#11–#16, #42 e #43); fez o merge de 18 PRs (#6–#10, #17–#20, #29–#31, #33–#36, #39 e #42) | Login com token e `401` tratado; distância até a clínica; regras de agendamento (antecedência, horário da clínica, conflito) |
| **Edson Henrique Abreu de Souza** (`Edsouzaa`) | Aulas 03 (servidor mock e CRUD), 04 (token no cofre e Sair), 05 (`httpExterno.js` e ViaCEP), 06 (foto de perfil e biometria em service), 08 (lembrete que acompanha remarcação), 12–13 (mapa, SMS pelos dois caminhos, matriz de consolidação) e 14 (testes de falha e relatório de bugs) | `services/cofre.js`, `services/httpExterno.js`, `services/cep.js`, `services/camera.js`, `services/biometria.js`, `services/sms.js`, `components/FotoPerfil.js`, `components/MapaClinica.js`, `SmsController.java`, `testes/falhas-perifericos.test.mjs`, `theme.js` e `components/`, `docs/decisoes/DA-14` a `DA-17` | 35 commits; 23 PRs (#2, #3, #5–#10, #21–#28 e #35–#41); fez o merge de #1, #4, #11, #14 e #15 | Foto de perfil com permissão negada; mapa da clínica; SMS de cancelamento (gateway simulado e app de mensagens); `npm test` com os cenários de falha |
| **Gustavo dos Santos Oliveira** (`gustavoliveira259-debug`) | Aula 03 (telas de CRUD de médicos e pacientes consumindo a API), API Spring completa (JWT, JPA/H2, consultas, horários, especialidades), perfis de acesso, pedidos de consulta e remarcação, upgrade do Expo SDK 58, e2e e área segura | `screens/Medico/`, `screens/Paciente/`, `screens/Pedido/`, `screens/Remarcacao/`, `screens/Historico/`, `back/.../controller/`, `back/.../model/`, `back/.../auth/`, `e2e/smoke-web.js`, `app.config.js` | 22 commits; 12 PRs (#1, #4, #17–#20 e #29–#34); fez o merge de #2, #3, #5, #12, #13, #16, #21, #27, #28 e #43 | CRUD de médicos com lista recarregada do servidor; perfis (recepção, médico, paciente); pedido de consulta aceito pela recepção; API fora do ar tratada |

**Sobre a autoria:**

- O PR #43 (Splash e oferta de biometria) foi aberto por André, tem o commit registrado como
  `GitHub Copilot` e o merge foi feito por Gustavo.
- 12 commits têm a linha `Co-authored-by: Claude` (assistente de IA): 7 de Edson, 4 de Gustavo e
  1 de André. Cada integrante responde pelo código desses commits na arguição.
- "Fez o merge" não é o mesmo que revisar. Dos 43 PRs, **32 foram aprovados** antes do merge.
  Os 11 sem aprovação são:
  - 10 PRs empilhados (#22–#26, #32, #37, #38, #40 e #41), que entraram em outra branch e
    chegaram à `main` dentro de PRs aprovados (#21, #31, #35, #36 e #39);
  - o #42, que entrou direto na `main` **sem aprovação**.
- Quem aprovou cada PR aparece ao abrir o PR no GitHub (barra lateral **Reviewers**).

**Como conferir no Git:**

```bash
git shortlog -sn --no-merges main     # commits por autor
git log --author="Edsouzaa" --oneline # commits de um integrante
git log --oneline --graph --all       # branches e merges do time
```

No GitHub: **Insights → Contributors** e a aba **Pull requests** (filtro *Closed*).

### Evidências por aula

| Aulas | Evidência esperada | Situação no projeto |
|---|---|---|
| 01–02 | Repositório, README, `main` protegida, branch por módulo, PRs revisados | ✅ 43 PRs com merge (33 direto na `main`, 10 empilhados), 32 aprovados; uma branch por assunto (`feat/`, `fix/`, `docs/`, `chore/`) |
| 03 | CRUD de médicos e pacientes pela API, carregando/erro, lista recarregada | ✅ Telas Médicos e Pacientes, componente `Estados.js` |
| 04 | Token no `expo-secure-store`, `api.js` como único cliente HTTP, `401` tratado, logout | ✅ `cofre.js`, `api.js` (`sessaoExpirou`), botão **Sair** com `POST /logout` |
| 05 | `httpExterno.js` separado, integração real, registro de decisão | ✅ ViaCEP pelo `httpExterno.js`; [DA-14](docs/decisoes/DA-14-http-externo-separado.md) |
| 06 | Foto de perfil, biometria com saída por senha, distância, permissão negada | ✅ `camera.js`, `biometria.js`, `localizacao.js` |
| 07 | Sinais vitais via BLE (modo real e simulado) | ❌ **Pendência:** não implementado |
| 08–09 | Lembrete que acompanha a consulta; push ou estado indisponível | 🟡 Lembrete local (criar, remarcar, cancelar); push mostrado como indisponível ([DA-16](docs/decisoes/DA-16-lembrete-acompanha-remarcacao.md)) |
| 10–11 | Conflitos sem travar (progresso e cancelar), medições, sincronização | ❌ **Pendência:** o conflito é conferido na API (`409`), sem processamento em segundo plano nem sincronização periódica |
| 12–13 | Mapa acessível (também em texto), SMS pelos dois caminhos, matriz | ✅ `MapaClinica.js` + texto; `sms.js` ([DA-17](docs/decisoes/DA-17-sms-por-dois-caminhos.md)); [matriz](docs/MATRIZ_DE_CONSOLIDACAO.md) |
| 14 | `npm test` verde, falhas de periféricos, relatório de bugs | ✅ `npm test` 56/56; [relatório de bugs](docs/RELATORIO_DE_BUGS.md) |

### Roteiro dos 10 minutos

Sugestão de divisão, conforme a Matriz: confirmem no ensaio.

| Tempo | Bloco | O que mostrar | Quem conduz |
|---|---|---|---|
| 0:00–1:00 | Abertura | Time, problema da clínica e a Matriz de Contribuições | André |
| 1:00–5:30 | Demonstração ao vivo | Fluxo abaixo, cada um na própria parte | Todos |
| 5:30–7:30 | Arquitetura e decisões | Camada `services/` (nenhuma tela fala direto com rede, cofre ou periférico) e a DA-14 ou DA-15 | Edson |
| 7:30–9:00 | Qualidade e versionamento | `npm test` verde, um cenário de falha (ex.: câmera negada), `git log --graph` e um PR revisado | Edson (testes) e André (repositório) |
| 9:00–10:00 | Fechamento | Recurso mais frágil, pendências e o que o time faria diferente | Gustavo |

**Fluxo da demonstração:**

| # | Passo | Aulas | Quem demonstra |
|---|---|---|---|
| 1 | Login por senha (ou biometria), token guardado no cofre | 04, 06 | André |
| 2 | Lista de médicos vinda da API; cadastrar ou editar um médico | 03 | Gustavo |
| 3 | Localização: mapa da clínica e distância até ela | 05, 06, 12 | Edson (mapa) / André (GPS) |
| 4 | Agendar consulta e mostrar o lembrete local agendado | 08 | André |
| 5 | Foto de perfil pela câmera, negando a permissão uma vez | 06 | Edson |
| 6 | Cancelar a consulta: lembrete some e SMS de cancelamento é oferecido | 08, 13 | Gustavo (cancelamento e histórico) / Edson (SMS) |
| 7 | Falha provocada: parar a API Spring e mostrar "Não foi possível conectar ao servidor." com **Tentar novamente** | 03, 04 | Gustavo |

**Servidores no ar antes de começar:** neste projeto, só a **API Spring na porta 3002** e o
**Expo na 8081**. Os mocks antigos (json-server na 3000 e auth-api na 3001) não são mais usados
pelo app. O celular encontra a API pelo IP do Expo, e não por `localhost` (ver
[Por que `localhost` não funciona no celular](#por-que-localhost-não-funciona-no-celular)).
Usar apenas as contas de teste: nenhum token nem dado real na tela projetada.

### Pendências declaradas

- **Bluetooth / sinais vitais (Aula 07):** não implementado.
- **Processamento sem travar e sincronização em segundo plano (Aulas 10–11):** não
  implementados. O lembrete só se ajusta a remarcações feitas em outro aparelho quando a lista
  de Consultas é aberta.
- **Push (Aula 09):** não implementado; o app mostra o motivo ("push indisponível").
- **Gateway de SMS:** simulado; a mensagem fica na caixa de saída da API e não chega ao celular.
- **HTTPS:** a API local usa HTTP; HTTPS só com a publicação no Render.
- **Recurso mais frágil:** a conexão celular ↔ computador (mesma rede, firewall nas portas 8081
  e 3002). Redes de escola que isolam aparelhos impedem o uso; o contorno é o celular como roteador.

### Checklist antes do dia

- [ ] Ensaiar duas vezes com cronômetro, no aparelho e na máquina da apresentação
- [ ] Clonar em pasta limpa, rodar `npm install` e seguir este README do zero
- [ ] Testar o espelhamento do celular no projetor
- [ ] Conferir o IP da máquina no dia (ou usar o celular como roteador)
- [ ] API e Expo já no ar, app aberto na tela de Login antes de começar
- [ ] Rodar `npm test` na véspera e escolher o cenário de falha que será mostrado
- [ ] Fonte do terminal e do editor maior; notificações do computador e do celular silenciadas
- [ ] **Plano B:** capturas de tela de cada passo do fluxo e um vídeo de até 2 minutos do app no
      aparelho. Se o app não abrir no primeiro minuto, seguir o roteiro pelo plano B, sem depurar ao vivo

## Equipe e colaboração

- Uma branch por assunto (`feat/`, `fix/`, `chore/`, `docs/`).
- Commits no padrão `tipo: descrição` em português (ex.: `fix: corrige cadastro de médico`).
- Toda mudança entra na `main` por Pull Request. Todos os PRs que entraram direto na `main` foram
  aprovados, exceto o #42.

## Licença

Ainda não definida pela squad.
