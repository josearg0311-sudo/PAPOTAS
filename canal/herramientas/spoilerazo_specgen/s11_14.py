import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}

save({"id":"P11","slug":"chicas_pesadas","titulo":"Chicas pesadas en 45 segundos 💅👑","cierre":"¿QUIÉN ERAS TÚ? | COMENTA","publicar":"2026-12-23 20:00",
"narracion":"[excited] Chicas pesadas en cuarenta y cinco segundos. Spoiler: la nueva se vuelve peor que las malas.\n[excited] ¡Esto es Spoilerazo!\n[playful] Una chica que creció en África entra por primera vez a una prepa. Y es como entrar a la selva... pero peor.\n[sarcastic] Ahí mandan Las Plásticas: tres chicas guapísimas, populares... y malísimas.\n[curious] Sus nuevos amigos le proponen un plan: infiltrarse con ellas y destruirlas desde adentro.\n[playful] Les cambia las cremas, les da barritas para engordar... ¡y funciona!\n[tense] Pero poco a poco se convierte en una de ellas. Hasta deja a sus amigos.\n[shouting] Entonces sale a la luz el libro de chismes... ¡y toda la escuela explota en una pelea!\n[sad] La líder termina atropellada por un autobús. Bueno, sobrevive.\n[happy] Al final, la chica pide perdón, gana un concurso de matemáticas y todos hacen las paces.\n[curious] ¿Tú quién eras en la prepa? Te leo.",
"fondos":{"A":"a sunny african savanna with acacia trees and giraffes far away","B":"a busy colorful high school hallway with lockers","C":"a high school cafeteria with tables and trays","D":"a pink girly bedroom full of fashion magazines and mirrors","E":"a high school gym with bleachers","F":"a school parking lot with a yellow school bus"},
"escenas":[E("Chicas pesadas","B","three glamorous mean teenage girls in pink outfits posing with arrogant faces, arms crossed","in_fast","aparece"),
E("Una chica que creció","A","a cheerful curious teenage girl with red hair and a backpack, waving happily","in","derecha"),
E("Ahí mandan","C","three glamorous mean teenage girls in pink outfits walking in slow motion, the blonde leader in the middle with a smug face","in","luz"),
E("Sus nuevos amigos","C","a goth teenage girl with dark makeup and a fun boy in sunglasses whispering a secret plan, sneaky faces","in","nervio"),
E("Les cambia las cremas","D","a sneaky red haired teenage girl swapping face cream jars and holding a golden snack bar, mischievous grin","in_fast",""),
E("Pero poco a poco","B","a red haired teenage girl now in a pink outfit with sunglasses, arrogant pose, flipping her hair","in","derecha"),
C("Entonces sale","a chaotic high school hallway with dozens of cartoon teenage girls having a silly pillow-style fight, papers flying everywhere, total comedy chaos","in_fast","temblor"),
E("La líder termina","F","a blonde teenage girl in a pink outfit with a neck brace and a cast on her arm, shocked dizzy face, stars around her head","in_fast","temblor"),
E("Al final","E","a happy red haired teenage girl holding a golden trophy, smiling with her goth friend and her fun friend","out","luz")]})

save({"id":"P12","slug":"elf","titulo":"Elf en 45 segundos 🎄🧝","cierre":"¿TE GUSTA LA NAVIDAD? | COMENTA","publicar":"2026-12-24 14:00",
"narracion":"[excited] Elf en cuarenta y cinco segundos. Spoiler: salva la Navidad cantando.\n[excited] ¡Esto es Spoilerazo!\n[playful] Un bebé se mete al costal de Santa y termina en el Polo Norte. Lo crían los duendes.\n[sarcastic] El problema: crece y mide casi dos metros. Pésimo duende.\n[curious] Un día descubre que es humano, y que su papá vive en Nueva York... en la lista de los niños malos.\n[excited] Viaja a la ciudad vestido de duende y todo le parece mágico.\n[playful] Come espagueti con dulces y jarabe, abraza a desconocidos... y se pelea con un Santa falso.\n[sad] Su papá, un señor amargado, no le cree nada y lo corre.\n[tense] Pero en Nochebuena, el trineo de Santa se descompone en el parque.\n[shouting] ¡Y para que vuele, toda la ciudad se pone a cantar!\n[happy] El papá se ablanda y por fin abraza a su hijo.\n[curious] ¿Tú eres de los que aman la Navidad? Te leo.",
"fondos":{"A":"a snowy north pole elf workshop full of toys and candy canes","B":"a busy snowy new york style city street with christmas lights, no text","C":"a cozy diner kitchen table with a big plate of spaghetti covered in candy and syrup","D":"a toy department store decorated for christmas with a big throne","E":"a serious grey office in a tall building with a desk and papers","F":"a snowy city park at night with christmas lights and a broken sleigh"},
"escenas":[E("Elf en","A","a very tall cheerful man in a green elf costume with yellow tights, singing with arms open","in_fast","aparece luz"),
E("Un bebé se mete","A","a cute chubby baby peeking out of a big red sack full of gifts, giggling","in","polvo"),
E("El problema","A","a giant clumsy man in a green elf costume sitting on a tiny chair next to tiny elves, awkward smile","in",""),
E("Un día descubre","A","a giant man in a green elf costume crying dramatically holding an old photo","in","nervio"),
E("Viaja a la ciudad","B","a giant man in a green elf costume amazed and spinning in the snow, sparkling eyes","in_fast","derecha"),
E("Come espagueti","C","a giant man in a green elf costume happily eating spaghetti covered in candy and syrup, messy face","in",""),
E("Su papá","E","a grumpy businessman in a grey suit pointing to the door angrily, steam coming out of his ears","in_fast","temblor"),
E("Pero en Nochebuena","F","a chubby santa claus with a broken sleigh, scratching his head, worried face","in","niebla"),
C("Y para que vuele","a flying golden sleigh with santa claus over a snowy city park at night, a crowd of cartoon people singing below with open mouths, magical golden sparkles","in_fast","luz")]})

save({"id":"P13","slug":"son_como_ninos","titulo":"Son como niños en 45 segundos 🏡🤪","cierre":"¿IRÍAS CON TUS AMIGOS? | COMENTA","publicar":"2026-12-24 20:00",
"narracion":"[excited] Son como niños en cuarenta y cinco segundos. Spoiler: ganan el partido... otra vez.\n[excited] ¡Esto es Spoilerazo!\n[sad] Cinco amigos que jugaban básquetbol de niños se reencuentran treinta años después en el funeral de su entrenador.\n[happy] Así que rentan una casa en el lago con sus familias para todo un fin de semana.\n[playful] Uno es súper exitoso, otro está quebrado... y todos tienen hijos pegados al celular.\n[excited] Entonces les enseñan a jugar como antes: afuera, ensuciándose y haciendo tonterías.\n[shouting] Juegan a la ruleta con flechas... ¡y se lanzan del columpio al lago!\n[tense] Pero aparece el equipo rival de la infancia y los reta a una revancha.\n[playful] Cinco señores panzones contra cinco señores panzones. Épico.\n[happy] Al final, nuestro amigo falla el tiro a propósito para que el otro se sienta ganador.\n[curious] ¿Tú harías un viaje así con tus amigos? Te leo.",
"fondos":{"A":"a sunny lake house with a wooden dock and pine trees","B":"a small church garden with flowers on a cloudy day","C":"a cozy cabin living room with a fireplace","D":"a lake with a big rope swing hanging from a tree","E":"an outdoor basketball court next to a lake at sunset"},
"escenas":[E("Son como niños","E","five chubby middle aged men in matching basketball jerseys celebrating with a trophy, silly faces","in_fast","aparece"),
E("Cinco amigos","B","five middle aged men in black suits hugging and crying together, comedic tears","in","niebla"),
E("Así que rentan","A","five happy middle aged men with sunglasses arriving with suitcases and pool floaties, excited faces","in","derecha"),
E("Uno es súper","C","three bored kids staring at their glowing phones on a couch, zombie faces","in",""),
E("Entonces les enseñan","A","a chubby dad in a hawaiian shirt teaching kids to skip rocks, all laughing and dirty with mud","in","luz"),
C("Juegan a la ruleta","a chubby middle aged man flying off a big rope swing into a lake screaming happily, friends cheering on the shore, huge splash","in_fast","temblor"),
E("Pero aparece","E","five grumpy chubby middle aged men in rival red jerseys, arms crossed, challenging face","in","nervio"),
E("Cinco señores","E","two chubby middle aged men jumping for a basketball in slow motion, bellies bouncing, epic faces","in_fast","temblor"),
E("Al final","E","a kind middle aged man shrugging and smiling softly while holding a basketball, warm sunset glow","out","luz")]})

save({"id":"P14","slug":"jumanji","titulo":"Jumanji en 45 segundos 🎲🦏","cierre":"¿LO JUGARÍAS? | COMENTA","publicar":"2026-12-25 14:00",
"narracion":"[excited] Jumanji en cuarenta y cinco segundos. Spoiler: el juego se los traga... y luego los escupe.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un niño encuentra un juego de mesa enterrado que suena con tambores.\n[tense] Empieza a jugar con su amiga... ¡y el juego lo absorbe!\n[sad] Se queda atrapado en la selva durante veintiséis años.\n[playful] Hasta que dos hermanos encuentran el juego y tiran los dados.\n[shouting] ¡Salen murciélagos, monos locos y una estampida de rinocerontes por la sala!\n[excited] Y también sale él, ya adulto, barbón y vestido con hojas.\n[tense] Para terminar, hay que llegar al final... mientras los persigue un cazador que lo quiere muerto.\n[shouting] La casa se inunda, crece la selva... ¡y por fin gritan: Jumanji!\n[happy] Todo se revierte y regresan al pasado, como si nada.\n[curious] ¿Tú jugarías Jumanji? Te leo.",
"fondos":{"A":"a construction site at dusk with a hole in the ground","B":"an old big mansion attic with dusty furniture","C":"a dense dark jungle with giant leaves and vines","D":"a cozy old house living room","E":"a flooded house living room with jungle plants growing everywhere","F":"a sunny small town street in the past with old cars"},
"escenas":[E("Jumanji en","D","a mysterious old wooden board game box glowing with golden light, with dice on top","in_fast","aparece luz"),
E("Un niño encuentra","A","a curious boy holding an old wooden board game, amazed face","in","polvo"),
E("Empieza a jugar","B","a boy being sucked into a swirling green magic vortex, his friend screaming","in_fast","temblor"),
E("Se queda atrapado","C","a lonely boy hiding scared in the jungle among giant leaves","in","niebla"),
E("Hasta que dos","B","a brother and sister kneeling over an old wooden board game, rolling the dice, curious faces","in",""),
C("Salen murciélagos","a stampede of cartoon rhinos and elephants crashing through a cozy living room, crazy monkeys jumping on the furniture, two kids screaming, chaos and dust","in_fast","temblor"),
E("Y también sale","D","a tall bearded wild man dressed in leaves and vines, confused face","in_fast","derecha"),
E("Para terminar","C","a grumpy hunter with a big mustache and a safari hat, angry face, holding binoculars","in","nervio"),
E("La casa se inunda","E","a bearded man and a woman and two kids screaming together around a glowing board game","in_fast","temblor")]})
