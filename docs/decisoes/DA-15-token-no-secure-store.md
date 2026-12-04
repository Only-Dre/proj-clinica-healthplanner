# DA-15 — Token de sessão no `expo-secure-store`

**Contexto:** o token JWT ficava no AsyncStorage, que não é criptografado. Em um aparelho com
root, ou em um backup, ele pode ser lido e usado para chamar a API em nome do usuário por até
1 h. A biometria (DA-05) só libera um token salvo, então a segurança dela depende de onde ele
fica.

**Decisão:** o token passa a ficar no `expo-secure-store` (Keystore no Android, Keychain no
iOS), lido e gravado só por `front/src/services/cofre.js`. O usuário logado (nome, perfil,
ids), que não é segredo, continua no `useStorage`.

**Alternativas consideradas:**

- *Criptografar o valor no AsyncStorage:* exigiria guardar uma chave em algum lugar do
  aparelho, que é exatamente o que o Keystore/Keychain já faz.
- *Não salvar o token:* acabaria com o login por biometria e exigiria senha a cada abertura.

**Consequência:** no navegador não há cofre; ali o token continua no `localStorage`
(declarado no README). Se o cofre nativo falhar, o token fica só na memória e a sessão vale
enquanto o app estiver aberto, em vez de cair para um armazenamento aberto.
