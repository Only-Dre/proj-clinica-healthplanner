# HealthPlanner — Sistema de Agendamento para Clínica Médica

> Projeto integrador da Unidade Curricular **Aplicações Mobile**, construído ao longo de 16 aulas.

**Squad:** André Luiz Rodrigues Fernandes, Edson Henrique Abreu de Souza, Gustavo dos Santos Oliveira
**Curso:** Superior de Tecnologia em Análise e Desenvolvimento de Sistemas — Turma STADS
**Professor:** Prof. Dr. Maurício Falvo

Documentos complementares:

- [Manual de uso](docs/MANUAL_DE_USO.md) — para quem usa o app na clínica, sem termos técnicos.
- [Decisões arquiteturais](docs/DECISOES_ARQUITETURAIS.md) — por que o projeto é como é.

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

**Situação atual:** o app usa dois servidores locais de desenvolvimento (um para login,
médicos e pacientes; outro para consultas), ambos em **HTTP**. A API definitiva com HTTPS
ainda não existe — o backend Spring da pasta `back/` é um protótipo e não está ligado ao app.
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
      especialidades e horários, consumindo a API RESTful — *especialidades e horários vêm do
      json-server (porta 3000)*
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
- [x] Confirmação/cancelamento de consulta enviado por SMS — *abre o app de mensagens do
      aparelho com o texto pronto; não há gateway de SMS*
- [x] Funcionalidade de agendamento de consultas (paciente) — *feito pela recepção; o paciente
      não tem acesso próprio*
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
| Login | Entrada por e-mail e senha, ou desbloqueio por biometria da sessão já salva | Menu |
| Menu | Saudação com o nome do usuário, cartões de acesso às áreas e botão **Sair** no cabeçalho | Médicos, Pacientes, Consultas, Agenda do médico, Especialidades, Horários, Localização, Login (ao sair) |
| Médicos (listagem) | Lista em ordem alfabética com foto ou iniciais, pesquisa por nome/especialidade, detalhes ao tocar, editar e excluir | Cadastro/Edição de Médico |
| Cadastro/Edição de Médico | Formulário com foto opcional pela câmera e endereço preenchido pelo CEP | Médicos |
| Pacientes (listagem) | Lista, pesquisa por nome/CPF, editar e excluir | Cadastro/Edição de Paciente |
| Cadastro/Edição de Paciente | Formulário com foto opcional pela câmera | Pacientes |
| Consultas (listagem) | Consultas ordenadas por data, editar e cancelar | Cadastro/Edição de Consulta |
| Cadastro/Edição de Consulta | Escolha de paciente e médico, data e hora; agenda o lembrete e oferece SMS de confirmação | Consultas |
| Agenda do médico | Horários da semana e próximas consultas por dia; o perfil `medico` vê a própria agenda, a recepção escolhe o médico | — |
| Especialidades | Lista, cadastro, renomear e excluir; o formulário de médico usa esta lista | — |
| Horários de atendimento | Horários semanais por médico, com validação de formato e de conflito | — |
| Localização | Mapa da clínica, botão de rota no app de mapas, distância em linha reta e tempo a pé | — |
| Splash | Tela de abertura com o logo. Existe em `src/screens/Splash`, mas **não está registrada** na navegação: o app abre direto no Login | — |

## Tecnologias

- [React Native](https://reactnative.dev/) 0.88 com [Expo](https://expo.dev/) **SDK 58**
- React Navigation (`@react-navigation/native`, `@react-navigation/stack`)
- `expo-image-picker` (câmera), `expo-local-authentication` (biometria), `expo-location`
  (GPS), `expo-notifications` (lembretes), `expo-splash-screen`, `expo-build-properties`
- `react-native-safe-area-context` (área segura das barras do sistema)
- `@expo/vector-icons` (ícones Ionicons), `expo-sms` (SMS pelo app de mensagens),
  `react-native-maps` (mapa da clínica)
- `@react-native-async-storage/async-storage` (sessão salva no aparelho)
- `@react-native-picker/picker` (seleção de especialidade, médico e paciente)
- API mock em Node puro (`front/servidor/auth-api.js`) e `json-server` (`front/db_clinica.json`)
- ViaCEP (consulta de endereço por CEP)
- `playwright-core` (teste end-to-end) e `node --test` (testes unitários das regras de agenda)
- Backend protótipo: Spring Boot 4.1 / Java 25 (`back/`)

### Web Services de terceiros

| Serviço | Situação | Uso |
|---|---|---|
| ViaCEP | ✅ Integrado (HTTPS) | Preencher endereço do médico pelo CEP |
| Notificação push (Expo Push / FCM / APNs) | ❌ Pendente | Lembretes enviados pelo servidor |
| SMS pelo app de mensagens do aparelho (`expo-sms`) | ✅ Integrado | Confirmação/cancelamento de consulta; o usuário toca em enviar |
| Gateway de SMS (envio automático pelo servidor) | ❌ Pendente | Confirmação/cancelamento sem ação do usuário |
| Provedor de mapas (Google Maps / Apple Maps) | ✅ Integrado | Mapa da clínica no celular; no APK Android exige `GOOGLE_MAPS_API_KEY` |
| OpenStreetMap | ✅ Integrado | Mapa da clínica na versão web |

## Pré-requisitos

- [Node.js](https://nodejs.org/) **22.13+ ou 24.3+** (exigência do Expo SDK 58)
- npm
- [Expo Go](https://expo.dev/go) **compatível com o SDK 58** instalado no celular físico,
  **ou** um emulador Android/iOS configurado
- Git
- Para o teste end-to-end: Google Chrome
- Para o backend Java (opcional): JDK 25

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
| `EXPO_PUBLIC_API_URL` | `src/config/BaseURL.js` | No APK, sim. No Expo Go, não. | URL base da API de login/médicos/pacientes. Se vazia, usa o IP do Expo na porta 3001. |
| `EXPO_PUBLIC_CONSULTAS_URL` | `src/services/consultas.js` | No APK, sim. No Expo Go, não. | URL base do serviço de consultas. Se vazia, usa o IP do Expo na porta 3000. |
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

`localhost` (127.0.0.1) significa "esta própria máquina". Rodando no celular, `localhost:3001`
aponta para o **celular**, onde não há servidor nenhum — por isso o app precisa do **IP do
computador na rede** (ex.: `192.168.0.10:3001`).

O app descobre esse IP sozinho: o Expo informa o endereço do computador em
`Constants.expoConfig.hostUri` (ex.: `192.168.0.10:8081`), e `src/config/BaseURL.js` e
`src/services/consultas.js` trocam só a porta. Isso só funciona com o Expo rodando; no APK não
existe `hostUri`, então é preciso definir `EXPO_PUBLIC_API_URL` e `EXPO_PUBLIC_CONSULTAS_URL`.

No navegador e no emulador iOS, `localhost` funciona porque app e servidores estão na mesma
máquina. No emulador Android, o computador é `10.0.2.2`.

### Subindo a API mock (durante o desenvolvimento)

São **dois** servidores, cada um em um terminal, na pasta `front`:

```bash
# Login, médicos e pacientes — porta 3001
node servidor/auth-api.js
```

```bash
# Consultas — porta 3000
npm run mock-api
```

### Servidores e portas

| Serviço | Comando (em `front/`) | Porta | Para quê |
|---|---|---|---|
| Expo / Metro | `npx expo start --go --lan` | 8081 | Entrega o código do app ao Expo Go e ao navegador |
| API de login e cadastros | `node servidor/auth-api.js` | 3001 | `/login`, `/logout`, `/perfil`, `/medicos`, `/pacientes` (exigem `Authorization: Bearer <token>`, exceto `/login` e `/logout`) |
| json-server | `npm run mock-api` | 3000 | `/consultas`, `/especialidades` e `/horarios`, gravados em `db_clinica.json` |
| Backend Spring (opcional) | `./mvnw spring-boot:run` (em `back/`) | 8080 | Protótipo da API definitiva; o app ainda não o usa |

Os servidores das portas 3000 e 3001 escutam em `0.0.0.0` para aceitar conexões do celular.
No Windows, o firewall precisa permitir o Node.js nas portas 8081, 3000 e 3001; com a rede
marcada como **Pública**, ele bloqueia por padrão.

### Credenciais de teste

Definidas em `front/servidor/auth-api.js` (somente para desenvolvimento):

| Perfil | E-mail | Senha |
|---|---|---|
| Recepção (`recepcao`) | `recepcao@clinica.com` | `clinica123` |
| Médico (`medico`) | `joao@clinica.com` | `medico123` |

Hoje os dois perfis veem as mesmas telas — ver [Limitações conhecidas](#limitações-conhecidas).

## Como executar

Com os dois servidores da seção anterior no ar, abra um terceiro terminal em `front`:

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

Backend Java (opcional, ainda não usado pelo app):

```bash
cd back
./mvnw spring-boot:run
```

## Estrutura de pastas

```
proj-clinica-healthplanner/
├── README.md                    ← este arquivo
├── docs/
│   ├── MANUAL_DE_USO.md         ← manual para o usuário final
│   └── DECISOES_ARQUITETURAIS.md
├── back/                        ← backend Spring Boot (protótipo, não integrado ao app)
│   └── src/main/java/br/com/healthplanner/back/
│       ├── auth/                ← login com JWT: AuthController, AuthService, JwtUtil,
│       │                          SecurityConfig e DTOs de login
│       ├── controller/          ← DoctorController, PatientController
│       └── dto/                 ← DoctorDTO, PatientDTO
└── front/                       ← app Expo
    ├── App.js                   ← navegação (stack): Login → Menu → telas
    ├── app.config.js            ← configuração do Expo (permissões, plugins, versionCode)
    ├── eas.json                 ← perfis de build (preview = APK, production = AAB)
    ├── .env.example             ← nomes das variáveis de ambiente
    ├── db_clinica.json          ← dados do json-server (consultas, especialidades, horários)
    ├── servidor/auth-api.js     ← API mock de login, médicos e pacientes (Node puro)
    ├── e2e/smoke-web.js         ← teste end-to-end no navegador
    ├── assets/                  ← ícones e imagens
    └── src/
        ├── theme.js             ← cores, espaçamentos, raios e sombra usados em todas as telas
        ├── components/          ← Botao, CampoTexto, CampoBusca, Avatar, LinhaInfo, Estados
        │                          (carregando/erro/vazio), Formulario (seção e rodapé),
        │                          FotoPerfil, MapaClinica (.web.js no navegador), BotaoMenu,
        │                          MedicoForm, PacienteForm
        ├── config/              ← BaseURL.js (URL da API) e clinica.js (endereço e rota)
        ├── hooks/useStorage.js  ← leitura/gravação local (AsyncStorage / localStorage)
        ├── screens/             ← uma pasta por tela: Login, Menu, Medico, Paciente,
        │                          Consulta, Agenda, Especialidade, Horario, Localizacao,
        │                          Splash (não usada)
        ├── services/            ← acesso a dados e recursos nativos (tabela abaixo)
        └── utils/               ← alerta.js (celular e navegador), agenda.js e horarios.js
                                   (regras puras, com testes *.test.mjs)
```

## Camada de serviços

As telas não chamam `fetch` nem APIs nativas diretamente: passam pelos arquivos de
`front/src/services/`.

| Arquivo | Responsabilidade |
|---|---|
| `api.js` | Toda chamada à API da porta 3001: login, logout, CRUD de médicos e pacientes. Envia o token salvo, aplica timeout de 8 s, converte erros em mensagens em português e, em `401`, apaga o token e sinaliza sessão expirada (`sessaoExpirou`, `irParaLogin`). |
| `consultas.js` | CRUD de consultas, especialidades e horários no json-server (porta 3000), com timeout de 8 s. |
| `sms.js` | Se o aparelho tem SMS, pergunta se quer avisar o paciente e abre o app de mensagens com o texto de confirmação ou cancelamento. No navegador não faz nada. |
| `cep.js` | Consulta o ViaCEP (HTTPS) e devolve logradouro, cidade e UF. |
| `localizacao.js` | Pede permissão de localização em primeiro plano e lê a posição atual. |
| `notificacoes.js` | Cria o canal Android, pede permissão, agenda o lembrete 1 h antes da consulta (ou na hora, se faltar menos de 1 h) e cancela lembretes. Não funciona no navegador. |

Apoio fora de `services/`: `config/BaseURL.js` (URL da API), `hooks/useStorage.js`
(armazenamento local com fallback em memória) e `utils/alerta.js` (`Alert` no celular,
`window.alert`/`confirm` no navegador).

## Decisões arquiteturais

Registradas em [docs/DECISOES_ARQUITETURAIS.md](docs/DECISOES_ARQUITETURAIS.md): Expo
gerenciado no Expo Go, navegação em pilha com estado local, camada de serviços, dois servidores
mock, sessão local com biometria, lembretes locais, alertas compatíveis com o navegador,
`app.config.js` com variáveis de ambiente, HTTP liberado no APK e permissões mínimas.

## Permissões necessárias

Declaradas em `front/app.config.js`. Cada uma tem uso real no código:

| Recurso | Quando é solicitado | Comportamento se negado |
|---|---|---|
| Câmera | Ao tocar em adicionar/alterar foto no formulário de médico ou de paciente | Explica a recusa e, se bloqueada, oferece abrir os ajustes; a foto é opcional e o cadastro continua |
| Biometria | Ao tocar em "Entrar com biometria"; o botão só aparece se houver sessão salva e o aparelho tiver biometria cadastrada | Login por e-mail e senha continua disponível |
| Localização (GPS) | Ao abrir a tela Localização; somente em primeiro plano | Mantém o endereço da clínica na tela; se não puder perguntar de novo, oferece abrir os ajustes |
| SMS | Não pede permissão: o app só abre o app de mensagens, e quem envia é o usuário | — |
| Mapa | Não pede permissão própria; mostra a posição do usuário só se a localização já foi liberada | O mapa continua mostrando a clínica |
| Bluetooth | Não implementado | Não é solicitado |
| Notificações | Ao agendar ou editar uma consulta | A consulta é salva sem lembrete, com aviso na tela |

Justificativa técnica de cada permissão declarada:

| Permissão | Plataforma | Justificativa |
|---|---|---|
| `CAMERA` / `NSCameraUsageDescription` | Android/iOS | Foto de perfil do médico e do paciente (`FotoPerfil.js`) |
| `USE_BIOMETRIC`, `USE_FINGERPRINT` / `NSFaceIDUsageDescription` | Android/iOS | Desbloquear a sessão salva (`LoginScreen.js`); `USE_FINGERPRINT` atende Android 8 e anteriores |
| `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` / `NSLocationWhenInUseUsageDescription` | Android/iOS | Distância até a clínica, só com o app aberto (`services/localizacao.js`) |
| `POST_NOTIFICATIONS` | Android 13+ | Lembrete de consulta (`services/notificacoes.js`) |
| `RECEIVE_BOOT_COMPLETED`, `VIBRATE` | Android | Adicionadas por `expo-notifications`: reagendar lembretes após reiniciar o aparelho e vibrar ao notificar |
| `INTERNET` | Android | Comunicação com a API, com o ViaCEP e com o Google Maps |

Bloqueadas de propósito (bibliotecas adicionam, o app não usa): `READ_EXTERNAL_STORAGE`,
`WRITE_EXTERNAL_STORAGE`, `SYSTEM_ALERT_WINDOW`, `RECORD_AUDIO`; no iOS, galeria de fotos e
localização "sempre".

## Testes

```bash
# em front/ — com os três servidores no ar e o Expo rodando para web (npx expo start --web)
npm run test:e2e
```

```bash
# em front/ — não precisa de servidor
npm run test:unit
```

```bash
# em back/
./mvnw test
```

| Comando | O que cobre |
|---|---|
| `npm run test:e2e` | Teste end-to-end no navegador (Chrome real via `playwright-core`): login; cadastro de médico mostra sucesso e volta para a lista; exclusão de médico pede confirmação e remove; erro ao salvar paciente aparece uma única vez (com falha simulada do servidor); botão Sair encerra a sessão e apaga o token. |
| `npm run test:unit` | Regras puras com `node --test`: validação de horários (formato, fim depois do início, conflito no mesmo dia) e montagem da agenda do médico (filtro, ordem e agrupamento por dia). |
| `./mvnw test` | `contextLoads` (o contexto Spring sobe), `AuthControllerTest` (login válido e inválido) e `CrudControllerTest` (CRUD de médico e de paciente). |

O e2e cria e apaga um médico de verdade na API mock. Capturas de tela das falhas ficam em
`front/e2e/resultados/`. Última execução: **5 de 5 passos passaram** (com o Microsoft Edge
via `CHROME_PATH`); `npm run test:unit`: **8 de 8**.

**O que a suíte NÃO cobre:**

- Nada roda em Android ou iOS: câmera, biometria, GPS, notificações e o layout com as barras
  do sistema só foram testados à mão.
- Telas de consultas, agenda do médico, especialidades, horários, localização/mapa, edição de
  paciente e busca por CEP (verificadas à mão no navegador).
- SMS e mapa nativo: só testados na versão web, onde o SMS é pulado e o mapa é o OpenStreetMap.
- Sessão expirada (401) e timeout.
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
npx eas-cli env:create --name EXPO_PUBLIC_API_URL --value http://IP_DO_NOTEBOOK:3001 --visibility plaintext --environment preview
npx eas-cli env:create --name EXPO_PUBLIC_CONSULTAS_URL --value http://IP_DO_NOTEBOOK:3000 --visibility plaintext --environment preview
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

## Limitações conhecidas

**Segurança e dados**

- A comunicação com a API **usa HTTP, sem criptografia**. O APK libera HTTP de propósito
  (`usesCleartextTraffic` em `app.config.js`) para alcançar os servidores de teste. Isso não
  é aceitável com dados reais de pacientes.
- As senhas de teste ficam em texto puro em `servidor/auth-api.js`, e o token é guardado no
  aparelho sem criptografia (AsyncStorage).
- Médicos, pacientes e sessões ficam **só na memória** do `auth-api.js`: reiniciar o servidor
  apaga cadastros novos e derruba todos os logins (o app mostra "Sessão expirada").
- O token não tem prazo de validade: a sessão termina pelo botão **Sair** ou quando o
  `auth-api.js` é reiniciado. Se o Sair for usado sem rede, o token é apagado do aparelho, mas
  continua válido no servidor até ele reiniciar.
- A biometria apenas desbloqueia a sessão salva no aparelho; ela não autentica na API.

**Funcionalidades**

- Perfis `recepcao` e `medico` veem as mesmas telas; a única diferença é que o médico abre a
  própria agenda direto. Não há controle de acesso.
- Não implementados: Bluetooth, push, sincronização em segundo plano e multithread.
- O SMS não é automático: o app abre o app de mensagens e o usuário confirma o envio.
- A agenda do médico liga o usuário ao cadastro de médico pelo e-mail; sem médico com o mesmo
  e-mail, ela mostra o seletor de médico como para a recepção.
- Os horários de atendimento não bloqueiam o agendamento: uma consulta pode ser marcada fora
  deles.
- As coordenadas da clínica são fictícias (centro de São Carlos - SP). A distância é em linha
  reta e o tempo é estimado a pé.
- A foto de médicos e pacientes fica só no aparelho (caminho local); a imagem não é enviada
  para a API, e em outro aparelho aparecem as iniciais do nome.
- Consultas aceitam data e hora digitadas como texto (`AAAA-MM-DD` e `HH:MM`), sem calendário,
  e não há verificação de conflito de horário.
- O backend Spring (`back/`) não está ligado ao app e guarda tudo em memória. Ele já tem login
  com JWT, mas a `SecurityConfig` libera todas as rotas (`anyRequest().permitAll()`), então o
  token ainda não protege nada.

**Ambiente**

- Celular e computador precisam estar na mesma rede, e o firewall precisa liberar as portas
  8081, 3000 e 3001. Redes que isolam aparelhos (comum em Wi-Fi de escola) impedem o uso; o
  contorno é usar o celular como roteador.
- No navegador não há lembretes, câmera, biometria nem SMS; o mapa é o do OpenStreetMap.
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

## Equipe e colaboração

- Uma branch por assunto (`feat/`, `fix/`, `chore/`, `docs/`).
- Commits no padrão `tipo: descrição` em português (ex.: `fix: corrige cadastro de médico`).
- Toda mudança entra na `main` por Pull Request revisado por outro integrante da squad.

## Licença

Ainda não definida pela squad.
