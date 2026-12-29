# Finanças Lagares: como publicar

Projeto pessoal. Use sua conta pessoal do GitHub e do Google, não as da Engegrun.

## 1. Publicar no GitHub Pages (cerca de 5 min)
1. Entre no GitHub como `m-lagares` e crie um repositório **público** chamado `financas-lagares`.
2. Clique em **Add file > Upload files** e arraste **todos os arquivos e pastas** extraídos do zip (não a pasta que os contém). O `index.html` precisa ficar na raiz.
3. Clique em **Commit changes**.
4. Vá em **Settings > Pages**, em *Source* escolha **Deploy from a branch**, branch **main**, pasta **/ (root)**, e salve.
5. Em alguns minutos o app abre em `https://m-lagares.github.io/financas-lagares/`.

O repositório é público, mas só tem o código. Seus lançamentos nunca vão para o GitHub. Não suba backups lá.

## 2. Instalar no celular
Abra o endereço no Chrome do celular, toque no menu (três pontos) e em **Instalar aplicativo**. No iPhone, use o Safari: Compartilhar > Adicionar à Tela de Início.

## 3. Ligar a sincronização (Firebase, cerca de 10 min)
Sem esta etapa o app funciona, mas cada aparelho guarda os próprios dados.

1. Em https://console.firebase.google.com, crie um projeto **novo** (ex.: `financas-lagares`). Não reaproveite o da despensa: assim as regras de lá não alcançam seus dados financeiros. O plano gratuito (Spark) basta.
2. **Authentication > Começar > Google**: ative e salve.
3. **Authentication > Configurações > Domínios autorizados**: adicione `m-lagares.github.io`.
4. **Firestore Database > Criar banco de dados**, em modo de produção. Região sugerida: `southamerica-east1` (São Paulo).
5. Na aba **Regras** do Firestore, apague tudo, cole o texto abaixo e publique:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /financas/{uid}/registros/{id} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

6. **Configurações do projeto > Seus aplicativos > Web (</>)**: registre o app e copie o bloco `firebaseConfig`.
7. No GitHub, abra `firebase-config.js`, clique no lápis e troque `null` pelo bloco copiado, mantendo `export const` no começo. Salve.
8. Abra o app, vá em **Ajustes > Entrar com Google**. Repita no outro aparelho com a mesma conta.

O bloco `firebaseConfig` pode ficar público: ele só identifica o projeto. Quem protege os dados são as regras do passo 5, então não pule esse passo.

## Atualizar o app
Extraia o zip, abra a pasta, selecione tudo (Ctrl+A) e arraste para a página de envio do GitHub, por cima do que está lá, e clique em **Commit changes**. O `firebase-config.js` deste pacote já tem a sua configuração, pode ir junto. No Firebase não precisa mexer.

Depois disso, computador e celular baixam a versão nova ao abrir o app com internet e mostram o aviso **Nova versão disponível**. Um toque atualiza. O número da versão e o botão Verificar atualização ficam em Ajustes > Geral.

Quem mexer no código precisa trocar o número de `VERSAO` em `app.js` e em `sw.js`, com o mesmo valor nos dois. Sem isso, os aparelhos não percebem a mudança.

## Ler prints e cupons
Lançar > **Ler print ou cupom** (galeria) ou **Tirar foto** (câmera do celular), ou cole um print com Ctrl+V no computador. No Android, com o app instalado, abra o print e toque em Compartilhar > Finanças. Se o app não aparecer na lista, espere um dia ou reinstale.

A leitura é feita no próprio aparelho: a imagem não é enviada nem guardada. Confira os valores antes de salvar e escolha a categoria.

## Importar planilha
Ajustes > Geral > Importar planilha. O modelo pode ser baixado ali mesmo.

## Personalizar
Ajustes > Aparência: tema claro ou escuro, cor do app, cores dos gráficos, colunas ou linhas, cantos, tamanho do texto e quais blocos aparecem no Início. As escolhas sincronizam junto com os dados.

## Cofrinho
Lançar > Cofrinho > Guardar ou Retirar. O valor sai do saldo e não conta como gasto. A chave "Somar cofrinho", no Início e em Ajustes, mostra o saldo com o que está guardado.

## Backup
Ajustes > Baixar backup. Vale fazer de vez em quando, principalmente se não ligar o Firebase: limpar os dados do Chrome apaga o que está só no aparelho.

## Créditos
Ícones Lucide (ISC). Fontes Bricolage Grotesque e Figtree (OFL). Firebase SDK e Tesseract.js (Apache 2.0).
