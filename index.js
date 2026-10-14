
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  Events
} = require("discord.js");

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error("Configure DISCORD_TOKEN, CLIENT_ID e GUILD_ID.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const comando = new SlashCommandBuilder()
  .setName("simular")
  .setDescription("Simula uma partida de futebol")
  .addStringOption(option =>
    option.setName("time1")
      .setDescription("Nome do primeiro time")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("time2")
      .setDescription("Nome do segundo time")
      .setRequired(true)
  );

const nomes = [
  "Kurona", "Kaiser", "Isagi", "Bachira",
  "Rin", "Sae", "Nagi", "Reo", "Chigiri",
  "Barou", "Hiori", "Kunigami", "Shidou",
  "Aiku", "Gagamaru", "Yukimiya", "Otoya",
  "Karasu", "Aryu", "Niko", "Sendou"
];

function aleatorio(max) {
  return Math.floor(Math.random() * max);
}

function escolher(lista) {
  return lista[aleatorio(lista.length)];
}

function gerarElenco() {
  const jogadores = [...nomes];

  for (let i = jogadores.length - 1; i > 0; i--) {
    const j = aleatorio(i + 1);
    [jogadores[i], jogadores[j]] =
      [jogadores[j], jogadores[i]];
  }

  return jogadores.slice(0, 11);
}

function gerarPartida(time1, time2) {
  const elenco1 = gerarElenco();
  const elenco2 = gerarElenco();

  const gols1 = aleatorio(5);
  const gols2 = aleatorio(5);

  const eventos = [];

  for (let i = 0; i < gols1; i++) {
    eventos.push({
      minuto: 1 + aleatorio(90),
      time: time1,
      jogador: escolher(elenco1)
    });
  }

  for (let i = 0; i < gols2; i++) {
    eventos.push({
      minuto: 1 + aleatorio(90),
      time: time2,
      jogador: escolher(elenco2)
    });
  }

  eventos.sort((a, b) => a.minuto - b.minuto);

  const posse1 = 35 + aleatorio(31);
  const posse2 = 100 - posse1;

  const finalizacoes1 = gols1 + aleatorio(10);
  const finalizacoes2 = gols2 + aleatorio(10);

  const noGol1 = Math.min(
    finalizacoes1,
    gols1 + aleatorio(5)
  );

  const noGol2 = Math.min(
    finalizacoes2,
    gols2 + aleatorio(5)
  );

  const escanteios1 = aleatorio(11);
  const escanteios2 = aleatorio(11);

  return {
    time1, time2, gols1, gols2,
    elenco1, elenco2, eventos,
    posse1, posse2,
    finalizacoes1, finalizacoes2,
    noGol1, noGol2,
    escanteios1, escanteios2
  };
}

function formatarElenco(nome, elenco) {
  return `**${nome}**\n` +
    elenco.map((jogador, i) =>
      `${i === 0 ? "🧤" : `${i + 1}.`} ${jogador}`
    ).join("\n");
}

client.once(Events.ClientReady, async () => {
  console.log(`Bot conectado: ${client.user.tag}`);

  const rest = new REST({ version: "10" })
    .setToken(TOKEN);

  try {
    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: [comando.toJSON()] }
    );

    console.log("Comando /simular registrado!");
  } catch (erro) {
    console.error("Erro ao registrar comando:", erro);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "simular") return;

  await interaction.deferReply();

  const time1 = interaction.options.getString("time1");
  const time2 = interaction.options.getString("time2");

  if (time1.trim().toLowerCase() ===
      time2.trim().toLowerCase()) {
    await interaction.editReply(
      "Escolha dois times diferentes!"
    );
    return;
  }

  const partida = gerarPartida(time1, time2);

  const resultado = partida.gols1 > partida.gols2
    ? `Vitória do **${time1}**!`
    : partida.gols2 > partida.gols1
      ? `Vitória do **${time2}**!`
      : "**Empate!**";

  const gols = partida.eventos.length
    ? partida.eventos.map(gol =>
        `**${gol.minuto}'** ⚽ ${gol.jogador} (${gol.time})`
      ).join("\n")
    : "Nenhum gol nesta partida.";

  const narracoes = partida.eventos.length
    ? partida.eventos.map(gol =>
        `**${gol.minuto}'** ${escolher([
          "Que jogada incrível!",
          "Finalização certeira!",
          "A torcida vai à loucura!",
          "Um gol para entrar na história!"
        ])} Gol de ${gol.jogador}, do ${gol.time}!`
      ).join("\n")
    : "As defesas dominaram a partida!";

  const embed = new EmbedBuilder()
    .setColor(0x16803c)
    .setTitle("🏆 FUTEBOL SIMULATOR")
    .setDescription(
      `⚽ **${time1} ${partida.gols1} x ` +
      `${partida.gols2} ${time2}**\n\n${resultado}`
    )
    .addFields(
      {
        name: "⚽ Gols",
        value: gols,
        inline: false
      },
      {
        name: "📋 Escalação",
        value:
          formatarElenco(time1, partida.elenco1) +
          "\n\n" +
          formatarElenco(time2, partida.elenco2),
        inline: false
      },
      {
        name: "📊 Estatísticas",
        value:
          `**Posse:** ${partida.posse1}% x ${partida.posse2}%\n` +
          `**Finalizações:** ${partida.finalizacoes1} x ${partida.finalizacoes2}\n` +
          `**No gol:** ${partida.noGol1} x ${partida.noGol2}\n` +
          `**Escanteios:** ${partida.escanteios1} x ${partida.escanteios2}`,
        inline: false
      },
      {
        name: "🎙️ Narração",
        value: narracoes,
        inline: false
      }
    )
    .setFooter({
      text: "Futebol Simulator • Partida fictícia"
    });

  await interaction.editReply({ embeds: [embed] });
});

client.login(TOKEN);
  
