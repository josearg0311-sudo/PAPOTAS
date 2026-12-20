import re,glob
D={
'P03':('Un barco "imposible de hundir", un amor de 3 días y una puerta que causó el debate más grande del cine.','#Titanic #JackyRose'),
'P04':('Olvidan a un niño en casa en Navidad… y dos ladrones descubren que fue el peor error de su vida.','#MiPobreAngelito #Navidad'),
'P05':('Una despedida de soltero en Las Vegas, un tigre en el baño, un bebé y… ¿dónde está el novio?','#QuePasoAyer #Comedia'),
'P06':('Un parque lleno de dinosaurios reales. ¿Qué podría salir mal? Todo.','#JurassicPark #Dinosaurios'),
'P07':('Un mapa del tesoro, un grupo de chamacos y un barco pirata escondido bajo tierra.','#LosGoonies #Aventura'),
'P08':('Cuatro años solo en una isla con un único amigo: un balón llamado Wilson.','#Naufrago #Wilson'),
'P09':('Un papá se disfraza de niñera para poder ver a sus hijos. Qué podría fallar…','#PapaPorSiempre #Comedia'),
'P10':('Un policía descalzo contra una banda entera en un rascacielos… en plena fiesta de Navidad.','#DuroDeMatar #Navidad'),
'P11':('La nueva de la escuela se infiltra en el grupo más popular… y termina siendo una de ellas.','#ChicasPesadas #Comedia'),
'P12':('Un humano criado por duendes viaja a Nueva York a buscar a su papá. Spoiler: no es duende.','#Elf #Navidad'),
'P13':('Cinco amigos de la infancia se reencuentran en una casa del lago… y vuelven a ser niños.','#SonComoNinos #Comedia'),
'P14':('Un juego de mesa que hace realidad cada jugada: estampidas, monos y lluvias en la sala.','#Jumanji #Aventura'),
'P15':('Mamá e hija amanecen en el cuerpo de la otra justo antes de la boda.','#UnViernesDeLocos #Comedia'),
'P16':('Un chavo viaja al pasado en un auto del tiempo… y casi borra su propia existencia.','#VolverAlFuturo #ViajeEnElTiempo'),
'P17':('Un reportero se queja de Dios… y Dios le presta sus poderes por una semana.','#BruceTodopoderoso #Comedia'),
'P18':('Un hombre sencillo que, sin proponérselo, vivió todos los grandes momentos de la historia.','#ForrestGump #Clasico'),
'P19':('Ella quiere espantarlo en 10 días. Él apostó a que la enamora en 10 días. ¿Quién gana?','#ComoPerderAUnHombre #Romance'),
'P20':('Un abogado mentiroso queda obligado a decir SOLO la verdad durante 24 horas.','#MentirosoMentiroso #Comedia'),
'P21':('Un papá en crisis vuelve a tener 17 años… y termina en la misma escuela que sus hijos.','#VolverALos17 #Comedia'),
'P22':('Un pirata excéntrico, un herrero y una maldición: tripulantes que bajo la luna son esqueletos.','#PiratasDelCaribe #Piratas'),
'P23':('Un amor de verano, 365 cartas sin respuesta y un final que hace llorar a todos.','#ElDiarioDeUnaPasion #Romance'),
'P24':('Un hombre descubre que toda su vida es un reality show… y que el mundo entero lo ve.','#ElShowDeTruman #Clasico'),
'P25':('Lo asesinan, se queda como fantasma… y necesita a una médium estafadora para salvar a su novia.','#Ghost #Romance'),
'P26':('Un papá adicto al trabajo consigue un control remoto que adelanta su vida… y se salta lo más importante.','#Click #Comedia'),
'P27':('Un millonario perdido, una chica muy directa y una semana que les cambia la vida a los dos.','#MujerBonita #Romance'),
'P28':('La Tierra se muere y un piloto cruza un agujero de gusano para salvarnos… pero el tiempo no perdona.','#Interestelar #CienciaFiccion'),
'P29':('Un chavo puede regresar al pasado leyendo sus diarios. Cada vez que arregla algo… lo empeora.','#ElEfectoMariposa #CienciaFiccion'),
'P30':('Un tiburón gigante aterroriza una playa en pleno verano. Van a necesitar un barco más grande.','#Tiburon #Clasico'),
'P31':('Un hombre queda atrapado a vivir en un aeropuerto… durante meses.','#LaTerminal #Comedia'),
'P32':('Un niño encuentra un extraterrestre en su patio y lo esconde en su clóset para ayudarlo a volver a casa.','#ET #Clasico'),
'P33':('Un astronauta se queda solo en Marte y tiene que sobrevivir con ciencia… y papas.','#MisionRescate #CienciaFiccion'),
'P34':('Un boxeador que nadie conoce recibe la oportunidad de pelear por el título mundial.','#Rocky #Clasico'),
'P35':('Una astronauta queda sola y a la deriva en el espacio, con poco oxígeno y sin nave para volver.','#Gravedad #CienciaFiccion'),
'P36':('Un papá entra a trabajar de guardia nocturno en un museo… donde todo cobra vida al anochecer.','#UnaNocheEnElMuseo #Comedia'),
'P37':('Un guardaespaldas sin ganas de vivir encuentra una razón para seguir: la niña que tiene que cuidar.','#HombreEnLlamas #Accion'),
'P38':('Una bibliotecaria lee en voz alta un libro prohibido y despierta a una momia de tres mil años.','#LaMomia #Aventura'),
'P39':('Un exagente retirado recibe la peor llamada: secuestran a su hija en París. Y él tiene habilidades muy especiales.','#BusquedaImplacable #Accion'),
'P40':('Un ladrón que roba secretos dentro de los sueños recibe un trabajo imposible: sembrar una idea.','#ElOrigen #CienciaFiccion'),
'P41':('Ocho soldados cruzan Francia en plena guerra para encontrar a un solo hombre y regresarlo a casa.','#SoldadoRyan #Belico'),
'P42':('Una periodista entra a trabajar con la jefa más temida del mundo de la moda.','#ElDiabloVisteALaModa #Comedia'),
'P43':('Un entrenador tiene que unir a un equipo dividido en un pueblo que no lo quiere.','#RecordandoALosTitanes #Deportes'),
'P44':('Un chavo al que molesta una pandilla de karatecas aprende karate… encerando coches.','#KarateKid #Clasico'),
'P45':('Una familia acoge a un chavo sin casa… y cambia su vida para siempre. Basada en hechos reales.','#UnSuenoPosible #HistoriaReal'),
'P46':('Un niño ve gente muerta, y un psicólogo intenta ayudarlo. El final cambia todo.','#SextoSentido #Suspenso'),
'P47':('Un papá sin dinero y su hijo pelean por salir adelante… y todo depende de unas prácticas sin sueldo. Historia real.','#EnBuscaDeLaFelicidad #HistoriaReal'),
'P48':('Un asteroide va directo a la Tierra, y la única esperanza es un equipo de perforadores petroleros.','#Armagedon #CineDeAccion'),
'P49':('Un hombre que cura con risas quiere ser doctor… aunque la escuela lo quiera correr. Historia real.','#PatchAdams #HistoriaReal'),
'P50':('Un policía encubierto se mete al mundo de las carreras callejeras… y se hace amigo del ladrón.','#RapidoYFurioso #Carreras'),
'P51':('Una niña genio con papás terribles y una directora malvada… descubre que tiene poderes.','#Matilda #PeliculasDeLos90'),
'P52':('Cada año, jóvenes pelean por sobrevivir en televisión. Ella se ofrece en lugar de su hermanita.','#LosJuegosDelHambre #CineDeAccion'),
'P53':('Un experto en conquistas enseña a otros a enamorar… pero con su propia cita todo le sale fatal.','#Hitch #Comedia'),
'P54':('Un piloto arrogante entra a la escuela de los mejores pilotos… y todo cambia en un vuelo.','#TopGun #Aviones'),
'P55':('Un perro espera a su dueño en la estación de tren… todos los días, durante años. Historia real.','#Hachiko #HistoriaReal'),
'P56':('Un chavo de 16 años se hace pasar por piloto, doctor y abogado… mientras un agente lo persigue. Historia real.','#AtrapameSiPuedes #HistoriaReal'),
'P57':('Una pareja adopta al perro más travieso del mundo… y cambia su vida para siempre.','#MarleyYYo #Perros'),
'P58':('Un general traicionado se vuelve esclavo y gladiador… para vengarse del emperador.','#Gladiador #CineEpico'),
'P59':('Un papá millonario finge quedar en la ruina para que sus hijos mimados aprendan a trabajar.','#NosotrosLosNobles #CineMexicano'),
'P60':('Un chavo sobrevive a un naufragio… en un bote con un tigre de bengala.','#LaVidaDePi #Aventura'),
'P61':('Una científica persigue tornados… y se mete justo en el más fuerte de todos.','#Twister #Tornados'),
}
out=["TEXTOS PARA YOUTUBE — SPOILERAZO (P03–P25)","Copia y pega cada bloque. Hora = hora de México.","Para TikTok usa el mismo título + descripción corta.",""]
for f in sorted(glob.glob('guiones/P*.md')):
    pid=re.search(r'P\d+',f).group()
    if pid not in D: continue
    t=open(f).read()
    tit=t.splitlines()[0][2:].strip()
    if pid=='P03': tit='Titanic en 45 segundos 🚢🧊'
    m=re.search(r'^publicar:\s*(.+)$',t,re.M)
    pub=m.group(1) if m else 'cuando quieras (es el estreno del canal; súbelo antes que P04)'
    cie=re.search(r'^cierre:\s*(.+?)\s*\|',t,re.M).group(1)
    cie=cie[:1]+cie[1:2].upper()+cie[2:].lower(); cie=cie.replace('navidad','Navidad')
    peli=re.split(r' en 45 segundos',tit)[0]
    hook,tags=D[pid]
    out+=["="*60,f"{pid} · {peli}",f"PUBLICAR: {pub}","LISTA DE REPRODUCCIÓN: Películas en 45 segundos","",
      "TÍTULO:",tit,"","DESCRIPCIÓN:",
      f"🍿 {peli} completa en 45 segundos… ¡con todo y final!",hook,"",
      f"💬 {cie} Te leo en los comentarios.","🔔 Suscríbete: cada día, 2 películas completas.","⚠️ Aviso: aquí SÍ hay spoilers.","",
      f"#Spoilerazo {tags} #ResumenDePeliculas #Peliculas #Cine #Spoilers #Shorts","",
      "COMENTARIO FIJADO:",f"{cie} 👇 ¿Qué peli quieres que resuma después?","",
      "CHECKLIST: subir · título · descripción · lista · 'No, no es para niños' · programar fecha/hora · (al publicarse) fijar comentario",""]
open('Vídeos listos/Textos YouTube P03-P25.txt','w').write("\n".join(out))
