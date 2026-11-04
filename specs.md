# Protótipo: Sistema de identificação de obras do museu da Antonio Meneghetti Faculdade (AMF)

## Objetivo
Criar um protótipo funcional de um sistema web em que o visitante aponta a câmera
do celular para uma obra e recebe um texto em realidade aumentada com a história
da obra, acompanhado de narração por voz de IA.

O foco agora é **apenas funcionalidade**, para teste. Design não é prioridade.

## Fluxo do usuário
1. O visitante escaneia um QR code, que abre o site no navegador do celular.
2. A página inicial tem um botão para abrir a câmera.
3. Ao tocar no botão, a câmera abre em tela cheia dentro do próprio site
   (sem sair para o app de câmera do celular).
4. O visitante aponta a câmera para uma obra.
5. O sistema identifica a obra e:
   - exibe um texto com a história dela em uma cena A-Frame, sobre a imagem da câmera;
   - toca uma narração em voz de IA com o mesmo conteúdo.

## Conteúdo
- Ainda não temos acesso às obras autorais de Antonio Meneghetti.
- Para o teste, escolha algumas obras famosas (ex.: 3 a 5) e escreva para cada uma
  um texto curto e direto contando sua história, que servirá também de roteiro
  para a narração.

## Reconhecimento das obras
- Usar MindAR (image tracking) integrado ao A-Frame, rodando no navegador.
- As imagens das obras são compiladas em um único arquivo .mind; o targetIndex
  identifica a obra, e o front busca no back-end o texto e o áudio correspondentes.

## Narração
- A narração será **gerada previamente** via TTS (text-to-speech): um arquivo de
  áudio por obra em AAC-LC (.m4a), mono, 48–64 kbps, formato escolhido por ter
  suporte em praticamente todos os navegadores de celular (Android e iOS) e ser
  mais leve que MP3.
- Os arquivos ficam armazenados e são servidos pelo back-end. Quando a obra é
  reconhecida, o front recebe o texto e a URL do áudio e toca a narração na hora,
  sem esperar geração.
- O back-end deve ter um endpoint ou script para gerar (ou regerar) o áudio de uma
  obra sempre que o texto dela for criado ou alterado.
- Recomende o serviço de TTS mais adequado para narração em português
  (ex.: OpenAI TTS, ElevenLabs, Google Cloud TTS, Piper), explicando o motivo
  da escolha.

## Arquitetura
- Usar Spec Driven Development: começar pela especificação (requisitos, fluxos,
  contratos da API e critérios de aceite) antes de implementar.

## Stack
- Front-end: React (com A-Frame para a exibição em RA)
- Back-end: Java (Spring Boot)

## Observações técnicas
- A cena A-Frame/MindAR deve ficar isolada em um componente React, sem o React
  gerenciar os elementos da cena, e ser carregada sob demanda (lazy load).
- Usar fonte MSDF com caracteres latinos para exibir acentos em português.
- O Spring Boot serve também o build do React (mesmo domínio, HTTPS).
- O toque no botão de abrir a câmera deve desbloquear a reprodução de áudio no iOS.

## O que espero receber
1. A especificação do sistema.
2. A recomendação do serviço de TTS.
3. A estrutura do projeto (front e back).
4. A implementação passo a passo, pronta para rodar e testar no celular.
