const {Client,GatewayIntentBits,ChannelType,PermissionFlagsBits,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle}=require('discord.js');
class CustomerBotManager {
  constructor(hooks){this.hooks=hooks;this.clients=new Map();}
  async start(id,token){
    if(this.clients.has(id))return this.clients.get(id);
    const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent]});
    client.on('messageCreate',async message=>{
      if(message.author.bot||!message.guild)return;
      const parts=message.content.trim().split(/\s+/),cmd=(parts.shift()||'').toLowerCase();
      try{
        if(cmd==='!daily'){
          const r=this.hooks.daily(message.author.id);
          if(!r.ok)return message.reply(r.message);
          return message.reply('Je hebt '+r.credits+' credits ontvangen. Nieuw saldo: **'+r.balance+' credits**.');
        }
        if(cmd==='!balance'){
          const balance=this.hooks.balance(message.author.id);
          return message.reply(balance===null?'Koppel je Discord-account eerst via de FREDDO website.':'Je saldo is **'+balance+' credits**.');
        }
        if(cmd==='!website')return message.reply('FREDDO HOSTING: '+this.hooks.websiteUrl+'/freddo-hosting.html');
        if(cmd==='!ticketpanel'){
          const embed=new EmbedBuilder().setColor(0xe83e5b).setTitle('FREDDO SUPPORT').setDescription('Klik op **Open ticket** om een privé supportticket te openen.');
          const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('freddo_ticket_open').setLabel('Open ticket').setStyle(ButtonStyle.Primary));
          return message.channel.send({embeds:[embed],components:[row]});
        }
      }catch(e){console.error('FREDDO bot command error:',e);message.reply('Er ging iets mis. Probeer het later opnieuw.').catch(()=>{});}
    });
    client.on('interactionCreate',async interaction=>{
      if(!interaction.isButton()||interaction.customId!=='freddo_ticket_open')return;
      try{
        const guild=interaction.guild;if(!guild)return;
        const existing=guild.channels.cache.find(c=>c.type===ChannelType.GuildText&&c.topic==='freddo-ticket:'+interaction.user.id);
        if(existing)return interaction.reply({content:'Je hebt al een ticket: '+existing,ephemeral:true});
        const channel=await guild.channels.create({name:'ticket-'+interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,18),type:ChannelType.GuildText,topic:'freddo-ticket:'+interaction.user.id,permissionOverwrites:[{id:guild.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},{id:interaction.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]},{id:client.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ManageChannels]}]});
        await channel.send('Welkom '+interaction.user+'! Beschrijf je vraag. Een stafflid helpt je zo snel mogelijk.');
        await interaction.reply({content:'Je ticket is aangemaakt: '+channel,ephemeral:true});
      }catch(e){console.error('Ticket error:',e);if(!interaction.replied)interaction.reply({content:'Ticket aanmaken mislukt. Controleer of de bot kanalen mag beheren.',ephemeral:true}).catch(()=>{});}
    });
    const ready=new Promise((resolve,reject)=>{client.once('ready',()=>resolve(client));client.once('error',reject);});
    await client.login(token);
    await ready;
    this.clients.set(id,client);
    client.once('ready',()=>console.log('[FREDDO BOT] '+client.user.tag+' online ('+id+')'));
    client.on('error',e=>console.error('[FREDDO BOT]',e));
    return client;
  }
  stop(id){const c=this.clients.get(id);if(c){c.destroy();this.clients.delete(id);}}
  stopAll(){for(const id of this.clients.keys())this.stop(id);}
}
module.exports={CustomerBotManager};
