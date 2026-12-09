# ☀️ Bom Dia com Dividendos

Gestão pessoal de dividendos da B3 · Ações e FIIs.

## Versões

| Versão | Data | O que mudou |
|--------|------|-------------|
| v1 | 2026-08-19 | Integração PlayInvest + Meus Dividendos + Guia do Investidor · Dashboard com mapa de calor DY + filtro de frequência |

---

## 🚀 Deploy no GitHub Pages

### 1. Instalar dependências

```bash
npm install
```

### 2. Testar localmente

```bash
npm run dev
# Acesse http://localhost:5173/Renda-Variavel/
```

### 3. Conectar ao GitHub e publicar

```bash
git init
git add .
git commit -m "v1 — primeiro deploy"
git branch -M main
git remote add origin https://github.com/hmisalesDesigner/Renda-Variavel.git
git push -u origin main
npm run deploy
```

### 4. Ativar GitHub Pages

1. No repositório, acesse **Settings → Pages**
2. Em **Source**, selecione **Branch: gh-pages**
3. Clique em **Save**
4. Aguarde ~2 minutos e acesse:
   👉 https://hmisalesDesigner.github.io/Renda-Variavel

---

## 🔄 Atualizações futuras

Sempre que receber um novo ZIP do Claude:

```bash
# Substitua src/App.jsx pelo novo arquivo
cp novo-App.jsx src/App.jsx

# Teste localmente
npm run dev

# Publique
git add .
git commit -m "v2 — descrição da mudança"
git push
npm run deploy
```

---

## ⚙️ Configurações antes de publicar

Abra `src/App.jsx` e ajuste no topo do arquivo:

```js
const DEMO_MODE = false
const CONFIG_DEFAULT = {
  GOOGLE_CLIENT_ID: "SEU_CLIENT_ID.apps.googleusercontent.com",
  ALLOWED_EMAIL:    "seu@email.com",
  DRIVE_FILE_NAME:  "bom-dia-dividendos-backup.json",
}
```

---

## 📦 Fontes de dados

| Fonte | O que fornece |
|-------|--------------|
| [PlayInvest](https://playinvest.com.br) | Histórico de dividendos, agenda mensal, últimos anúncios |
| [Meus Dividendos](https://www.meusdividendos.com) | Payout%, score, mapa de calor DY |
| [Guia do Investidor](https://data.guiadoinvestidor.com.br) | Agenda geral (15 min), radar histórico |
