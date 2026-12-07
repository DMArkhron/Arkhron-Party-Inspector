# Arkhron [D&D5e] — Party Inspector 0.4.3

English is the default interface language for new users. Existing language preferences are preserved.

[English documentation](README-EN.md)

Módulo para o Foundry VTT V14 e D&D 5e (base de dados 5.3.0). Interface em português, exclusiva para mestres. Não modifica fichas, macros, tokens ou dados das campanhas.

## Instalação

No Foundry, abra **Módulos Adicionais → Instalar Módulo** e cole o manifesto:

```text
https://raw.githubusercontent.com/DMArkhron/Arkhron-Party-Inspector/main/module.json
```

Ou baixe o [ZIP da versão 0.4.3](dist/arkhron-party-inspector-v0.4.3.zip) para instalação manual. Requer [Arkhron Hub](https://github.com/DMArkhron/Arkhron-Hub) 0.6.0 ou superior habilitado.

Feche o Foundry. Extraia a pasta arkhron-party-inspector dentro de Data/modules e reabra o aplicativo. Ative o módulo no mundo D&D 5e e recarregue.

## Uso

- Selecionar um token abre o painel rápido. Selecione mais de um para comparar.
- Na aba Arkhron Hub (dragão), use os ícones de cartão, grupo e ajustes para abrir os painéis individual, de grupo e de configuração.
- No painel rápido, **Fixar** adiciona os tokens selecionados ao grupo.
- Na visão do grupo, **Selecionados** adiciona a seleção atual; **PCs da cena** adiciona personagens com proprietário jogador. Remova cada cartão individualmente ou limpe a lista.
- Arraste fichas diretamente do diretório de Atores para a janela do grupo. Elas permanecem disponíveis mesmo sem tokens na cena.
- Use a busca e expanda/recolha categorias de estatísticas. PV têm barra colorida; CA e CD têm destaque; demais informações aparecem em indicadores e etiquetas.
- **Ficha** abre a ficha; **Localizar** centraliza a câmera se o token estiver na cena atual.
- Em Configurações do jogo > Configurar módulos > Party Inspector, use **Configurar campos**. Cada painel tem sua seleção independente.
- Alt+P abre o grupo. A abertura automática pode ser desligada.
- O cabeçalho exibe classe(s) e níveis individuais; NPCs sem classes exibem ND quando disponível. As barras de PV são sempre verdes.
- Selecione o idioma do módulo nas configurações: Português (Brasil), English, Español, Русский, Deutsch, Français ou Italiano. Recarregue quando solicitado. Nomes de fichas, classes e texto personalizado são mantidos conforme os dados do mundo.

As preferências dos campos são configurações locais do cliente; a lista de tokens é salva por mundo e compartilhada entre mestres. O painel usa os UUIDs dos tokens, portanto cópias não vinculadas de NPCs permanecem independentes. Tokens apagados são marcados como indisponíveis. Os campos usam os valores preparados do sistema, e efeitos ativos que modificam esses valores serão refletidos quando o painel atualizar.

CD de magia é a CD geral da ficha, não a CD específica de cada atividade. Um traço sem dados aparece como "—". Resistências condicionais registradas como texto e exceções de propriedades são exibidas quando disponíveis.

## Validação

Testes de extração de dados incluídos. Execute `node --test tests/stats.test.mjs` dentro da pasta do módulo. O Foundry completo não foi executado no ambiente de desenvolvimento; teste primeiro em um mundo de sandbox.

## Idioma / Language

Em Configurações do jogo → Configurar módulos, escolha o idioma individual deste módulo: Português (Brasil), English, Español, Русский, Deutsch, Français ou Italiano. Recarregue o mundo quando solicitado. Nomes e conteúdo criados pelo mestre são preservados.
