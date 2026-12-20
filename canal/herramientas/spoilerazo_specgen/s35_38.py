import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}



save({"id":"P35","slug":"gravedad","titulo":"Gravedad en 45 segundos 🛰️🌍","cierre":"¿IRÍAS AL ESPACIO? | COMENTA","publicar":"2027-01-04 20:00",
"narracion":"[excited] Gravedad en cuarenta y cinco segundos. Spoiler: regresa a la Tierra... sola.\n[excited] ¡Esto es Spoilerazo!\n[calm] Una doctora repara un telescopio en el espacio, mientras su compañero veterano flota contando chistes.\n[shouting] ¡De repente, una lluvia de basura espacial destruye su nave!\n[tense] Quedan los dos flotando, amarrados con un cable, con muy poco oxígeno.\n[sad] El cable no aguanta a los dos... y el veterano se suelta para salvarla. Se pierde en el espacio, tranquilo.\n[tense] Ella llega a una estación espacial... ¡y se incendia!\n[sad] Sin combustible, se rinde y apaga el oxígeno.\n[curious] Pero sueña que el veterano le dice cómo arrancar la cápsula.\n[excited] Llega a otra estación y se lanza hacia la Tierra entre llamas.\n[happy] Cae en un lago, nada hasta la orilla... y se pone de pie en la arena, con todo y la gravedad.\n[curious] ¿Tú te atreverías a ir al espacio? Te leo.",
"fondos":{"A":"outer space with planet earth below and a big space telescope","B":"outer space full of flying metal debris and sparks above earth","C":"inside a small space station with floating objects and red alarm lights","D":"a calm green lake shore with sand at sunset"},
"escenas":[E("Gravedad en","A","a brave woman astronaut in a white space suit floating, amazed happy face","in_fast","aparece"),
E("Una doctora","A","a woman astronaut fixing a panel and a relaxed veteran astronaut with a jetpack telling jokes, laughing","in","luz"),
E("De repente","B","two astronauts in white suits spinning away screaming among flying debris","in_fast","temblor"),
E("Quedan los dos","B","two astronauts tied together by a cable floating, worried faces","in","nervio"),
E("El cable","A","a veteran astronaut waving goodbye calmly while floating away, a woman astronaut crying reaching out","out","luz"),
E("Ella llega","C","a woman in a tank top floating inside a space station on fire, shocked face","in_fast","temblor"),
E("Sin combustible","C","a sad woman astronaut curled up inside a small capsule, eyes closed","in","luz"),
E("Pero sueña","C","a smiling veteran astronaut ghost-like dream appearing inside a capsule giving a thumbs up, a surprised woman","in","aparece"),
C("Llega a otra","a small space capsule falling through the sky surrounded by fire toward earth, dramatic","in_fast","temblor"),
E("Cae en un lago","D","a tired happy woman standing up on the sand by a lake, muddy, smiling at the sky","out","luz")]})

save({"id":"P36","slug":"noche_en_el_museo","titulo":"Una noche en el museo en 45 segundos 🦖🏛️","cierre":"¿TRABAJARÍAS AHÍ DE NOCHE? | COMENTA","publicar":"2027-01-05 14:00",
"narracion":"[excited] Una noche en el museo en cuarenta y cinco segundos. Spoiler: todo cobra vida.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un papá sin trabajo, que quiere impresionar a su hijo, consigue chamba como guardia nocturno de un museo.\n[curious] Los guardias viejitos le dan un consejo raro: no dejes salir a nada.\n[shouting] Y en la noche... ¡todo cobra vida!\n[playful] El esqueleto de dinosaurio quiere jugar a la pelota, un mono le roba las llaves y los vaqueros miniatura le declaran la guerra.\n[curious] ¿La razón? Una tabla mágica egipcia que despierta todo al anochecer.\n[tense] Pero los guardias viejitos la quieren robar para quedarse jóvenes.\n[excited] El papá organiza a todo el museo: los mini vaqueros, los romanos, los cavernícolas...\n[happy] Atrapan a los ladrones, salvan la tabla, y su hijo lo ve todo, súper orgulloso.\n[playful] Y se queda con el trabajo.\n[curious] ¿Qué exhibición te gustaría ver viva? Te leo.",
"fondos":{"A":"a grand natural history museum hall at night with a big dinosaur skeleton","B":"a museum gallery at night with miniature dioramas of the old west and ancient rome","C":"an egyptian room in a museum with a golden glowing stone tablet","D":"a museum entrance hall in the morning with big columns"},
"escenas":[E("Una noche","A","a nervous security guard with a flashlight, a friendly giant dinosaur skeleton behind him, scared face","in_fast","aparece"),
E("Un papá","D","a shy dad in a security guard uniform waving at his young son, hopeful face","in","luz"),
E("Los guardias","D","three funny old security guards with big mustaches whispering a secret","in","nervio"),
E("Y en la noche","A","a security guard screaming as a dinosaur skeleton runs toward him playfully","in_fast","temblor"),
E("El esqueleto","B","a security guard surrounded by tiny cowboys with lassos and a cheeky monkey holding his keys","in","nervio"),
E("La razón","C","a golden stone tablet glowing with magic light, a security guard amazed","in","luz"),
E("Pero los guardias","C","three funny old guards sneaking away with a golden tablet, evil grins","in","nervio"),
C("El papá organiza","a security guard leading an army of museum figures, a dinosaur skeleton, tiny cowboys and roman soldiers charging in a museum hall at night","in_fast","temblor"),
E("Atrapan","A","a happy security guard hugging his proud young son, a dinosaur skeleton smiling behind","in","luz"),
E("Y se queda","D","a proud security guard tipping his hat at the museum entrance at sunrise","out","luz")]})

save({"id":"P37","slug":"hombre_en_llamas","titulo":"Hombre en llamas en 45 segundos 🔥🧸","cierre":"¿LLORASTE? | COMENTA","publicar":"2027-01-05 20:00",
"narracion":"[excited] Hombre en llamas en cuarenta y cinco segundos. Spoiler: se cambia por ella.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un exagente, triste y sin ganas de nada, acepta un trabajo de guardaespaldas en la Ciudad de México.\n[sad] Tiene que cuidar a una niña... y al principio ni le habla.\n[happy] Pero ella le saca sonrisas: él la entrena para ganar en natación y se vuelven inseparables.\n[shouting] ¡Hasta que la secuestran frente a él! Lo hieren y casi no la cuenta.\n[tense] Al despertar, solo tiene una misión: encontrar a todos los culpables.\n[angry] Y uno por uno, va cayendo toda la banda... hasta llegar al jefe.\n[curious] Entonces descubre algo: ¡la niña sigue viva!\n[sad] El trato es él a cambio de ella. Y acepta sin pensarlo.\n[sad] Ella corre a los brazos de su mamá... y él se va con los secuestradores, en paz.\n[curious] ¿Qué final te hizo llorar más? Te leo.",
"fondos":{"A":"a sunny mexican colonial style house with a garden and a big gate","B":"a school swimming pool with lanes","C":"a busy colorful mexico city street","D":"a dark abandoned warehouse at night","E":"a lonely bridge on a road at sunset"},
"escenas":[E("Hombre en","E","a serious tough bodyguard in a dark shirt and sunglasses holding a small teddy bear, sad face","in_fast","aparece"),
E("Un exagente","A","a tired sad bodyguard in sunglasses arriving at a house gate, holding a small bag","in","luz"),
E("Tiene que","A","a cheerful little girl with a school uniform talking a lot, a grumpy bodyguard ignoring her","in","nervio"),
E("Pero ella","B","a little girl in a swim cap winning a race, a bodyguard cheering with a stopwatch","in","luz"),
C("Hasta que","a shocked bodyguard in sunglasses reaching out on a colorful mexico city street as a dark van drives away fast with a little girl looking back through the window","in_fast","temblor"),
E("Al despertar","D","a bandaged angry bodyguard with a determined face, dramatic shadows","in","nervio"),
E("Y uno por uno","D","a fierce bodyguard pointing at a scared boss in a fancy suit","in","temblor"),
E("Entonces","D","a bodyguard on a phone with tears of hope, surprised face","in","luz"),
E("El trato","E","a bodyguard walking slowly on a bridge at sunset, calm face","in","luz"),
E("Ella corre","E","a little girl hugging her mom crying with joy holding a teddy bear","out","luz")]})

save({"id":"P38","slug":"la_momia","titulo":"La momia en 45 segundos 🏺🪲","cierre":"¿LEERÍAS EL LIBRO? | COMENTA","publicar":"2027-01-06 14:00",
"narracion":"[excited] La momia en cuarenta y cinco segundos. Spoiler: un libro la revive y otro libro la mata.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un aventurero, una bibliotecaria súper lista y su hermano medio inútil buscan una ciudad perdida en el desierto de Egipto.\n[playful] Ahí encuentran un libro negro... y ella, claro, lo lee en voz alta.\n[shouting] ¡Y despierta a un sacerdote momificado hace tres mil años!\n[tense] La momia lanza plagas: langostas, escarabajos come gente, y una tormenta de arena con cara.\n[curious] ¿Qué quiere? Revivir a su amada... usando a la bibliotecaria como sacrificio.\n[excited] Pero existe un libro dorado que puede volverlo mortal.\n[tense] Lo encuentran justo a tiempo: ella lee el hechizo, la momia se vuelve mortal...\n[shouting] ¡Y el aventurero la atraviesa con una espada!\n[happy] La ciudad se derrumba, escapan en camello... y el hermano se queda con un montón de oro.\n[curious] ¿Tú leerías el libro? Te leo.",
"fondos":{"A":"a hot golden desert with ancient egyptian ruins and camels","B":"a dark ancient egyptian tomb with hieroglyphs and torches","C":"an egyptian city street with a giant sandstorm coming","D":"a huge golden egyptian temple hall with treasure"},
"escenas":[E("La momia","B","a funny scary bandaged mummy with glowing eyes raising his arms, dramatic face","in_fast","aparece"),
E("Un aventurero","A","a brave adventurer with a hat, a smart librarian with glasses and a goofy brother on camels","in","luz"),
E("Ahí encuentran","B","a smart librarian with glasses reading a black book aloud, curious face, the others shocked","in","nervio"),
E("Y despierta","B","a bandaged mummy sitting up in a stone coffin with a creepy smile, glowing eyes","in_fast","temblor"),
E("La momia lanza","C","three explorers running from a swarm of beetles, screaming","in_fast","polvo"),
E("Qué quiere","D","a mummy priest with a creepy smile pointing at a scared librarian","in","nervio"),
E("Pero existe","D","a smart librarian holding a golden glowing book, determined face","in","luz"),
E("Lo encuentran","D","a librarian reading from a golden book as a mummy screams, magic light","in","temblor"),
E("Y el aventurero","D","a brave adventurer with a hat holding a sword up heroically","in","luz"),
C("La ciudad","an adventurer, a librarian and a goofy brother riding camels away from collapsing egyptian ruins, the brother carrying a bag of gold coins","out","polvo")]})
