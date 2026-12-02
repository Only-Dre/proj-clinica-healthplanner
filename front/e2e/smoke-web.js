// Teste end-to-end (fumaça) da versão web do app, dirigindo um Chrome real.
//
// Pré-requisitos (ver README, seção "Testes"):
//   - servidor/auth-api.js na porta 3001
//   - npm run mock-api na porta 3000
//   - npx expo start --web na porta 8081
// Uso: npm run test:e2e
//
// Variáveis opcionais: CHROME_PATH (executável do Chrome/Chromium) e APP_URL.

const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const APP_URL = process.env.APP_URL || 'http://localhost:8081';
const SAIDA = path.join(__dirname, 'resultados');
const NOME_MEDICO = 'Teste E2E ' + Date.now().toString(36);

(async () => {
  fs.mkdirSync(SAIDA, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME_PATH });
  const page = await (await browser.newContext({ viewport: { width: 420, height: 860 } })).newPage();
  const dialogs = [];
  const errosPagina = [];
  page.on('pageerror', (e) => errosPagina.push(e.message));
  page.on('dialog', async (d) => {
    dialogs.push(d.message());
    await d.accept();
  });

  let falhas = 0;
  const passo = async (nome, fn) => {
    try {
      await fn();
      console.log('OK   ', nome);
    } catch (e) {
      falhas++;
      console.log('FALHA', nome, '-', e.message.split('\n')[0]);
      await page.screenshot({ path: path.join(SAIDA, `falha-${nome.replace(/\W+/g, '_')}.png`) });
    }
  };

  await page.goto(APP_URL, { timeout: 120000 });

  await passo('login com recepcao@clinica.com', async () => {
    await page.getByText('Health Planner').waitFor({ timeout: 120000 });
    await page.getByText('Entrar com e-mail e senha', { exact: true }).last().click();
    await page.getByText('Gerenciando sua Clínica').waitFor({ timeout: 15000 });
  });

  await passo('cadastro de médico mostra sucesso e volta para a lista', async () => {
    await page.getByText('Médico(a)s').first().click();
    await page.getByText('Cadastrar Novo Perfil').click();
    const campos = {
      'Ana Maria da Silva': NOME_MEDICO,
      '12345/MG': '99999/MG',
      'email@exemplo.com': 'e2e@teste.com',
      '(31) 99999-9999': '31911112222',
      'Rua das Flores': 'Rua Teste',
      'Nº': '10',
      'Belo Horizonte': 'BH',
      'MG': 'MG',
      '30123-456': '30123456',
    };
    for (const [placeholder, valor] of Object.entries(campos)) {
      await page.getByPlaceholder(placeholder, { exact: true }).fill(valor);
    }
    dialogs.length = 0;
    await page.getByText('Concluir Cadastro').click();
    await page.getByText(NOME_MEDICO).waitFor({ timeout: 10000 });
    if (!dialogs.some((d) => d.includes('cadastrado com sucesso'))) throw new Error('alerta de sucesso não apareceu');
    if (await page.getByText('Concluir Cadastro').isVisible()) throw new Error('continuou no formulário');
  });

  await passo('exclusão de médico pede confirmação e remove', async () => {
    await page.getByText(NOME_MEDICO).click();
    dialogs.length = 0;
    await page.getByText('Excluir', { exact: true }).last().click();
    await page.getByText(NOME_MEDICO).waitFor({ state: 'detached', timeout: 8000 });
    if (!dialogs.some((d) => d.includes('Deseja realmente excluir'))) throw new Error('confirmação não apareceu');
  });

  await passo('erro ao salvar paciente aparece uma única vez', async () => {
    await page.goto(APP_URL);
    await page.getByText('Gerenciando sua Clínica').waitFor({ timeout: 30000 }).catch(async () => {
      await page.getByText('Entrar com e-mail e senha', { exact: true }).last().click();
      await page.getByText('Gerenciando sua Clínica').waitFor();
    });
    await page.getByText('Pacientes').first().click();
    await page.getByText('Cadastrar Novo Paciente').click();
    // Simula falha do servidor só no POST de pacientes
    await page.route('**/pacientes', (r) =>
      r.request().method() === 'POST'
        ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"erro":"falha simulada"}' })
        : r.continue(),
    );
    await page.getByPlaceholder('Lucas Pereira Silva').fill('Paciente Erro');
    await page.getByPlaceholder('000.000.000-00').fill('11122233344');
    await page.getByPlaceholder('AAAA-MM-DD').fill('1990-01-01');
    await page.getByPlaceholder('(31) 99999-9999').fill('31900000000');
    await page.getByPlaceholder('email@exemplo.com').fill('p@e.com');
    dialogs.length = 0;
    await page.getByText('Concluir Cadastro').click();
    await page.waitForTimeout(2000);
    if (dialogs.length !== 1) throw new Error(`esperava 1 alerta, vieram ${dialogs.length}`);
  });

  await passo('sair encerra a sessão e volta ao login', async () => {
    await page.unrouteAll();
    await page.goto(APP_URL);
    await page.getByText('Gerenciando sua Clínica').waitFor({ timeout: 30000 }).catch(async () => {
      await page.getByText('Entrar com e-mail e senha', { exact: true }).last().click();
      await page.getByText('Gerenciando sua Clínica').waitFor();
    });
    dialogs.length = 0;
    await page.getByLabel('Sair da sessão').click();
    await page.getByText('Acesse sua conta').waitFor({ timeout: 8000 });
    if (!dialogs.some((d) => d.includes('encerrar a sessão'))) throw new Error('confirmação não apareceu');
    if (await page.evaluate(() => localStorage.getItem('token'))) throw new Error('token continuou salvo');
  });

  if (errosPagina.length) {
    falhas++;
    console.log('FALHA erros de JavaScript na página:\n  ' + errosPagina.join('\n  '));
  }

  await browser.close();
  console.log(falhas ? `\n${falhas} falha(s). Capturas em e2e/resultados/` : '\nTodos os passos passaram.');
  process.exit(falhas ? 1 : 0);
})();
