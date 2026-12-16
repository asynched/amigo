import type { MovementStyle, PetExpression, SpeciesId } from '../pixel/types';
import type { PetMood } from '../state/simulation';

export interface ConversationOption {
  label: string;
  reply: string;
  expr: PetExpression;
  happiness: number;
  xp: number;
}

export interface ConversationDef {
  prompt: string;
  options: [ConversationOption, ConversationOption, ConversationOption];
}

export interface AdventureOutcome {
  text: string;
  coins: number;
  xp: number;
  happinessBonus?: number;
  hungerBonus?: number;
}

export interface SpeciesPersonality {
  traitName: string;
  favoriteFoodId: string;
  movementStyle: MovementStyle;
  trickName: string;
  trickSpeech: string;
  greetings: string[];
  moodLines: Record<PetMood, string[]>;
  conversations: ConversationDef[];
  adventures: AdventureOutcome[];
}

export const SPECIES_PERSONALITY: Record<SpeciesId, SpeciesPersonality> = {
  dog: {
    traitName: 'Animado & Leal',
    favoriteFoodId: 'pizza',
    movementStyle: 'bouncy',
    trickName: 'Saltinho & Patinha',
    trickSpeech: 'Au! Olha só meu salto duplo!',
    greetings: [
      'Au au! Que bom te ver!',
      'Balançando o rabinho pra você!',
      'Hora de brincar? Tô pronto!',
      'Você é meu humano favorito!'
    ],
    moodLines: {
      sleeping: ['Zzz... sonhando com ossinhos...', 'Zzz... correndo no parque...'],
      sad: ['Au... senti sua falta por aqui.', 'Um cafuné já me anima!'],
      hungry: ['Minha barriga tá roncando, au!', 'Tem pizza ou petisco por aí?'],
      dirty: ['Opa, acho que pisei na lama!', 'Hora das bolhas de sabão!'],
      tired: ['Corri tanto que deu soninho...', 'Posso tirar uma soneca?'],
      happy: ['Tudo ótimo por aqui, au au!', 'Vamos aprontar alguma coisa?'],
      ecstatic: ['Tô radiante! Melhor dia de todos!', 'Alegria pura! Au au!']
    },
    conversations: [
      {
        prompt: 'Ei! Se a gente pudesse passear agora, onde iríamos?',
        options: [
          {
            label: 'No parque!',
            reply: 'Siiim! Vou correr atrás de todas as borboletas!',
            expr: 'excited',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Na pizzaria!',
            reply: 'Oba!! Pede uma fatia extra pra mim, au!',
            expr: 'happy',
            happiness: 12,
            xp: 8
          },
          {
            label: 'Ficar no sofá!',
            reply: 'Hehe, aconchego com você também é perfeito!',
            expr: 'shy',
            happiness: 8,
            xp: 7
          }
        ]
      },
      {
        prompt: 'Você sabia que eu aprendi a dar a patinha bem rápido?',
        options: [
          {
            label: 'Que esperto!',
            reply: 'Hehe! Fiquei até com as orelhas vermelhas!',
            expr: 'shy',
            happiness: 9,
            xp: 8
          },
          {
            label: 'Mostra de novo!',
            reply: 'Toma aqui a patinha! Au au!',
            expr: 'play',
            happiness: 11,
            xp: 8
          },
          {
            label: 'Vale petisco!',
            reply: 'Opa! Agora você falou a minha língua!',
            expr: 'excited',
            happiness: 10,
            xp: 9
          }
        ]
      },
      {
        prompt: 'Qual é o melhor momento do nosso dia juntos?',
        options: [
          {
            label: 'Hora dos jogos!',
            reply: 'Concordo! Adoro competir com você!',
            expr: 'excited',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Hora do carinho!',
            reply: 'Awn... nunca pare com o cafuné!',
            expr: 'shy',
            happiness: 12,
            xp: 7
          },
          {
            label: 'Todo momento!',
            reply: 'Au au! Meu coração até pulou aqui!',
            expr: 'happy',
            happiness: 12,
            xp: 9
          }
        ]
      }
    ],
    adventures: [
      { text: 'Desenterrou uma moedinha brilhante no quintal!', coins: 9, xp: 10, happinessBonus: 5 },
      { text: 'Fez amizade com um esquilo e ganhou um lanche!', coins: 5, xp: 12, hungerBonus: 8 },
      { text: 'Achou uma bolinha perdida atrás da cerca!', coins: 7, xp: 11, happinessBonus: 8 },
      { text: 'Correu atrás do próprio rabo e encontrou moedas!', coins: 12, xp: 14 }
    ]
  },

  cat: {
    traitName: 'Dengoso & Curioso',
    favoriteFoodId: 'sushi',
    movementStyle: 'prowl',
    trickName: 'Giro Felino',
    trickSpeech: 'Miau~ Elegância pura em um giro!',
    greetings: [
      'Miau~ Tava te esperando.',
      'Ronron... carinho por favor.',
      'Que bom que voltou, humano.',
      'Hmm... trouxe sushi hoje?'
    ],
    moodLines: {
      sleeping: ['Zzz... ronronando baixinho...', 'Zzz... em cima da caixinha...'],
      sad: ['Miau... tô precisando de dengo.', 'Olha pra mim um pouquinho...'],
      hungry: ['Miau! A tigela tá vazia...', 'Um combinadinho de sushi cairia bem.'],
      dirty: ['Eca, meu pelo não está impecável!', 'Hora de ficar cheiroso, miau.'],
      tired: ['Bocejo... hora da soneca real.', 'Meus olhinhos estão fechando...'],
      happy: ['Ronron... tô bem confortável.', 'Observando tudo por aqui, miau.'],
      ecstatic: ['Ronron nível máximo! Tudo perfeito!', 'Miau! Tô me sentindo da realeza!']
    },
    conversations: [
      {
        prompt: 'Miau... achei uma caixa de papelão misteriosa. O que faço?',
        options: [
          {
            label: 'Entra nela!',
            reply: 'Óbvio! Caixas são meu trono oficial!',
            expr: 'excited',
            happiness: 11,
            xp: 8
          },
          {
            label: 'Cheira antes!',
            reply: 'Sniff sniff... cheira a aventura e papelão!',
            expr: 'play',
            happiness: 9,
            xp: 8
          },
          {
            label: 'Tira soneca dentro!',
            reply: 'Você me entende tão bem, miau~',
            expr: 'shy',
            happiness: 10,
            xp: 7
          }
        ]
      },
      {
        prompt: 'Ronron... quanto você gosta do meu pelo macio?',
        options: [
          {
            label: 'É o mais fofo!',
            reply: 'Hmph... não precisava elogiar tanto assim~',
            expr: 'shy',
            happiness: 12,
            xp: 8
          },
          {
            label: 'Nota 1000!',
            reply: 'Claro, eu cuido dele todo dia, miau!',
            expr: 'happy',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Parece nuvem!',
            reply: 'Miau! Quero mais carinho então!',
            expr: 'excited',
            happiness: 11,
            xp: 9
          }
        ]
      },
      {
        prompt: 'Vi um pontinho brilhante na parede! Pego ele?',
        options: [
          {
            label: 'Pega agora!',
            reply: 'Zuum! Quase peguei, miau!',
            expr: 'play',
            happiness: 10,
            xp: 9
          },
          {
            label: 'Observa zen',
            reply: 'Fiquei hipnotizado pelo brilho...',
            expr: 'happy',
            happiness: 9,
            xp: 7
          },
          {
            label: 'Era só sol!',
            reply: 'Miau?! Me enganou direitinho, hehe!',
            expr: 'shy',
            happiness: 11,
            xp: 8
          }
        ]
      }
    ],
    adventures: [
      { text: 'Escalou o telhado e achou moedas brilhando!', coins: 10, xp: 11 },
      { text: 'Ganhou um petisco de peixe da vizinha simpática!', coins: 6, xp: 10, hungerBonus: 10 },
      { text: 'Caçou uma fita colorida e trouxe de presente!', coins: 8, xp: 12, happinessBonus: 7 },
      { text: 'Tirou soneca no sol e sonhou com um tesouro real!', coins: 12, xp: 13, happinessBonus: 5 }
    ]
  },

  fox: {
    traitName: 'Travesso & Ágil',
    favoriteFoodId: 'melancia',
    movementStyle: 'dash',
    trickName: 'Zigue-Zague',
    trickSpeech: 'Yip! Viu a velocidade desse zigue-zague?',
    greetings: [
      'Yip! Vamos aprontar algo hoje?',
      'Olha meu rabão fofinho!',
      'Aventureiro pronto pra ação!',
      'Trouxe novidades da floresta!'
    ],
    moodLines: {
      sleeping: ['Zzz... enroladinho no próprio rabo...', 'Zzz... plano secreto...'],
      sad: ['Yip... tô entediado por aqui.', 'Bora brincar pra animar!'],
      hungry: ['Comer algo doce agora seria incrível!', 'Saudade de uma melancia geladinha!'],
      dirty: ['Opa, muita poeira de aventura!', 'Um banho rapidinho resolve!'],
      tired: ['Até os ágeis precisam descansar...', 'Pausa na expedição...'],
      happy: ['Pronto pro próximo desafio, yip!', 'Olha só como eu tô esperto!'],
      ecstatic: ['Energia lá no alto! Yip yip!', 'Ninguém segura essa raposa hoje!']
    },
    conversations: [
      {
        prompt: 'Yip! Qual seria nossa próxima missão secreta?',
        options: [
          {
            label: 'Caça ao tesouro!',
            reply: 'Isso! Já vou preparar o mapa pixel!',
            expr: 'excited',
            happiness: 12,
            xp: 9
          },
          {
            label: 'Corrida maluca!',
            reply: 'Aposto que eu chego primeiro, hehe!',
            expr: 'play',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Piquenique secreto!',
            reply: 'Só se tiver melancia bem docinha!',
            expr: 'happy',
            happiness: 10,
            xp: 8
          }
        ]
      },
      {
        prompt: 'Meu rabo é o mais fofinho do mundo, né?',
        options: [
          {
            label: 'Com certeza!',
            reply: 'Hehe, você tem ótimo gosto!',
            expr: 'shy',
            happiness: 11,
            xp: 8
          },
          {
            label: 'Parece um travesseiro!',
            reply: 'Yip! Uso de cobertor quando faz frio!',
            expr: 'happy',
            happiness: 9,
            xp: 8
          },
          {
            label: 'É super estiloso!',
            reply: 'Obrigado!! Tô pronto pra desfilar!',
            expr: 'excited',
            happiness: 11,
            xp: 9
          }
        ]
      },
      {
        prompt: 'Se eu esconder uma moedinha, você consegue achar?',
        options: [
          {
            label: 'Em 5 segundos!',
            reply: 'Haha! Adoro esse espírito competitivo!',
            expr: 'play',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Vou precisar de dicas!',
            reply: 'Combinado, eu dou pistas bem fáceis!',
            expr: 'happy',
            happiness: 9,
            xp: 8
          },
          {
            label: 'Acho e divido contigo!',
            reply: 'Aww, melhor parceiro de aventuras!',
            expr: 'shy',
            happiness: 12,
            xp: 9
          }
        ]
      }
    ],
    adventures: [
      { text: 'Seguiu pegadas brilhantes e achou um baú pequeno!', coins: 13, xp: 14 },
      { text: 'Colheu frutinhas silvestres no caminho!', coins: 5, xp: 11, hungerBonus: 9 },
      { text: 'Deu um drible em uma folha voadora e ganhou moedas!', coins: 9, xp: 12, happinessBonus: 6 },
      { text: 'Mapeou um atalho secreto no jardim!', coins: 10, xp: 13, happinessBonus: 5 }
    ]
  },

  frog: {
    traitName: 'Zen & Saltitante',
    favoriteFoodId: 'sorvete',
    movementStyle: 'hop',
    trickName: 'Super Pulo',
    trickSpeech: 'Ribbit! Olha a altura desse pulo zen!',
    greetings: [
      'Ribbit! Tudo zen por aqui.',
      'Que dia bom pra pular!',
      'Croac! Sinto cheiro de petisco.',
      'Respira fundo e sorri, ribbit!'
    ],
    moodLines: {
      sleeping: ['Zzz... boiando numa vitória-régia...', 'Zzz... croac...'],
      sad: ['Ribbit... o lago tá meio quieto.', 'Um sorriso seu já ajuda!'],
      hungry: ['Croac... minha barriga pediu lanche.', 'Um sorvetinho cairia tão bem...'],
      dirty: ['Opa, precisa de mais água fresca!', 'Adoro hora do banho, ribbit!'],
      tired: ['Pulei demais hoje, croac...', 'Hora de fechar os olhões.'],
      happy: ['Em paz com o universo pixel!', 'Ribbit! Tudo fluindo bem!'],
      ecstatic: ['Iluminação zen completa! Ribbit!', 'Saltando nas nuvens de alegria!']
    },
    conversations: [
      {
        prompt: 'Ribbit... o que deixa seu dia mais tranquilo?',
        options: [
          {
            label: 'Música calma',
            reply: 'Croac~ Nada como boas notas no ar!',
            expr: 'happy',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Dia de chuva!',
            reply: 'Minha estação favorita!! Adoro poças!',
            expr: 'excited',
            happiness: 12,
            xp: 9
          },
          {
            label: 'Cuidar de você!',
            reply: 'Aww... fiquei todo coradinho, ribbit!',
            expr: 'shy',
            happiness: 12,
            xp: 8
          }
        ]
      },
      {
        prompt: 'Quer apostar quantos pulos eu dou sem parar?',
        options: [
          {
            label: 'Mais de dez!',
            reply: 'Desafio aceito! Boing, boing, boing!',
            expr: 'play',
            happiness: 11,
            xp: 8
          },
          {
            label: 'Pulo gigante!',
            reply: 'Croac! Quase encostei nas nuvens!',
            expr: 'excited',
            happiness: 11,
            xp: 9
          },
          {
            label: 'Devagar e zen!',
            reply: 'Sabedoria pura: um pulo de cada vez.',
            expr: 'happy',
            happiness: 9,
            xp: 8
          }
        ]
      },
      {
        prompt: 'Croac! Qual sorvete a gente divide hoje?',
        options: [
          {
            label: 'Morango!',
            reply: 'Oba!! É o meu sabor número um!',
            expr: 'excited',
            happiness: 12,
            xp: 9
          },
          {
            label: 'Menta!',
            reply: 'Combina comigo, fresquinho e verde!',
            expr: 'happy',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Duas bolas!',
            reply: 'Ribbit! Generosidade em forma de doce!',
            expr: 'shy',
            happiness: 11,
            xp: 8
          }
        ]
      }
    ],
    adventures: [
      { text: 'Encontrou moedas reluzentes perto da lagoa!', coins: 10, xp: 11 },
      { text: 'Ajudou um vaga-lume perdido e ganhou gratidão!', coins: 8, xp: 13, happinessBonus: 8 },
      { text: 'Pescou uma frutinha doce flutuando na água!', coins: 5, xp: 10, hungerBonus: 10 },
      { text: 'Achou um trevo de quatro folhas pixelado!', coins: 13, xp: 14 }
    ]
  },

  bee: {
    traitName: 'Elétrica & Doce',
    favoriteFoodId: 'bolinho',
    movementStyle: 'hover',
    trickName: 'Loop no Ar',
    trickSpeech: 'Bzz! Dei três voltinhas no ar sem cansar!',
    greetings: [
      'Bzz! Cheio de energia doce!',
      'Zumbindo de felicidade!',
      'Vamos colher alegria hoje!',
      'Bzz-bzz! Que bom te ver!'
    ],
    moodLines: {
      sleeping: ['Zzz... cochilando numa florzinha...', 'Zzz... bzz...'],
      sad: ['Bzz... minhas asinhas estão caidinhas.', 'Conversa comigo um pouquinho!'],
      hungry: ['Preciso de combustível doce! Bzz!', 'Um bolinho daria turbo nas asas!'],
      dirty: ['Opa, muito pólen grudado!', 'Bora polir essas listrinhas!'],
      tired: ['Zumbi demais hoje... bateria baixa.', 'Preciso recarregar dormindo!'],
      happy: ['Zumbindo no ritmo certo! Bzz!', 'Tudo docinho por aqui!'],
      ecstatic: ['Modo turbo ativado! Bzz-bzz!', 'Brilhando mais que mel dourado!']
    },
    conversations: [
      {
        prompt: 'Bzz! Qual flor tem o cheirinho mais gostoso?',
        options: [
          {
            label: 'Girassol!',
            reply: 'Amarelinho igual a mim! Adoro!!',
            expr: 'excited',
            happiness: 11,
            xp: 8
          },
          {
            label: 'Lavanda!',
            reply: 'Que aroma relaxante... bzz~',
            expr: 'happy',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Você é mais doce!',
            reply: 'Eita!! Minhas bochechas esquentaram, bzz!',
            expr: 'shy',
            happiness: 12,
            xp: 9
          }
        ]
      },
      {
        prompt: 'Quer ver minha dança secreta das abelhas?',
        options: [
          {
            label: 'Manda ver!',
            reply: 'Bzz-zuum! Zigue, gira e salta!',
            expr: 'play',
            happiness: 11,
            xp: 9
          },
          {
            label: 'Ela indica tesouro?',
            reply: 'Sim! Aponta direto pra alegria e moedas!',
            expr: 'excited',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Danço junto!',
            reply: 'Melhor dupla de dança do jardim!',
            expr: 'happy',
            happiness: 12,
            xp: 9
          }
        ]
      },
      {
        prompt: 'Bzz! Que tal preparar um bolo na colmeia?',
        options: [
          {
            label: 'Com bastante mel!',
            reply: 'Você acertou em cheio minha receita!',
            expr: 'excited',
            happiness: 12,
            xp: 9
          },
          {
            label: 'Com morangos!',
            reply: 'Vai ficar lindo e delicioso!',
            expr: 'happy',
            happiness: 10,
            xp: 8
          },
          {
            label: 'Eu ajudo a mexer!',
            reply: 'Trabalho em equipe deixa tudo mais doce!',
            expr: 'shy',
            happiness: 11,
            xp: 8
          }
        ]
      }
    ],
    adventures: [
      { text: 'Polinizou flores raras e ganhou moedas douradas!', coins: 11, xp: 12 },
      { text: 'Trouxe uma gotinha de néctar super doce!', coins: 6, xp: 10, hungerBonus: 9 },
      { text: 'Achou um botão brilhante no meio do jardim!', coins: 9, xp: 11, happinessBonus: 7 },
      { text: 'Competiu corrida com uma libélula e venceu!', coins: 13, xp: 14, happinessBonus: 5 }
    ]
  }
};
