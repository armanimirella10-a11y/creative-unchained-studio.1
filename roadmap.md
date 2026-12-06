# Roadmap

- [x] "Gerar com IA" da persona usando chaves Gemini do usuário / modelo local
- [x] Paleta de cores do personagem visível, com prévia do avatar
- [x] Instruções curtas e contexto reduzido para modelos pequenos (dolphin-phi)
- [ ] Usuário instalar um modelo local maior (ex.: qwen2.5:7b-instruct) para português coerente

## Áudio
- [x] Cancelar pedidos antigos e impedir vozes sobrepostas, com estado de carregamento.
- [x] Escolher vozes Google/pt-BR do aparelho, velocidade, tom e falas/mensagem completa.
- [x] Reutilizar áudio e limitar tentativas para economizar chamadas; ler cenas completas em blocos.
- [x] Validar controles no celular simulado e executar testes de regressão.

## Rodada atual: áudio e celular
- [x] Corrigir modelo de voz e avançar entre pares de chaves sem ultrapassar duas tentativas.
- [x] Verificar cancelamento, reaproveitamento e seletores já implementados.
- [x] Manter botões e campo de mensagem acessíveis em telas estreitas e viewport reduzido (teclado físico ainda não verificado).
- [x] Testar em conversa autenticada e executar regressões.

## Pacote completo
- [x] Abas e ficha de personagens.
- [x] Chaves de voz visíveis com salvamento automático.
- [x] Rotação econômica e preparação do próximo trecho durante reprodução.
- [x] Reserva comunitária automática e testes do pacote (resposta real confirmada).

## Lixeira de conversas
- [x] Mover para a lixeira sem apagar mensagens, consultar histórico e restaurar.
- [x] Excluir definitivamente apenas com confirmação; separar da lista e busca principais.
- [x] Testar o ciclo completo com conversa de teste autenticada.

## Aparência personalizável
- [x] Galeria completa, fontes e balões no chat e em Ajustes, com restauração do original.
- [x] Temas comemorativos automáticos e preferências locais protegidas contra falhas.
- [x] Testar escolhas, persistência e calendário sem alterar a operação do chat (30 testes e navegação autenticada em celular/computador; sem chamadas de geração ou voz).

## Galeria expandida e reprodução
- [x] Adicionar todas as estéticas aprovadas e categorias, mantendo o original reversível.
- [x] Aplicar paletas claras/escuras legíveis sem misturas genéricas e preservar filtro regulável.
- [x] Pausar e retomar no balão sem descartar áudio ou próximo bloco.
- [x] Verificar temas e áudio em conversa autenticada, executar regressões e salvar alterações.
