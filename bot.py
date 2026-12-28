import os, discord
from discord.ext import commands
from dotenv import load_dotenv
load_dotenv()
TOKEN=os.getenv("DISCORD_BOT_TOKEN")
if not TOKEN: raise RuntimeError("DISCORD_BOT_TOKEN ontbreekt in .env")
intents=discord.Intents.default()
intents.members=True
bot=commands.Bot(command_prefix="!",intents=intents)
@bot.event
async def on_ready():
    print(f"FREDDONL bot online als {bot.user}")
    try: await bot.tree.sync()
    except Exception as e: print("Slash sync fout:",e)
@bot.tree.command(name="ping",description="Controleer de botverbinding")
async def ping(interaction:discord.Interaction):
    await interaction.response.send_message("Pong! 🟢",ephemeral=True)
@bot.tree.command(name="verifieer",description="Geef jezelf de geverifieerde rol")
async def verifieer(interaction:discord.Interaction):
    role_id=int(os.getenv("DISCORD_VERIFIED_ROLE_ID","0"))
    role=interaction.guild.get_role(role_id) if interaction.guild else None
    if not role: return await interaction.response.send_message("Verificatierol niet ingesteld.",ephemeral=True)
    await interaction.user.add_roles(role)
    await interaction.response.send_message("Je bent geverifieerd!",ephemeral=True)
@bot.event
async def on_member_join(member):
    channel=member.guild.get_channel(int(os.getenv("DISCORD_WELCOME_CHANNEL_ID","0")))
    if channel: await channel.send(f"Welkom {member.mention} bij FREDDONL!")
bot.run(TOKEN)
