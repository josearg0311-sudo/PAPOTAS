import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}



save({"id":"P39","slug":"busqueda_implacable","titulo":"Búsqueda implacable en 45 segundos 📞🔎","cierre":"¿EL MEJOR PAPÁ DEL CINE? | COMENTA","publicar":"2027-01-06 20:00",
"narracion":"[excited] Búsqueda implacable en cuarenta y cinco segundos. Spoiler: el papá la encuentra.\n[excited] ¡Esto es Spoilerazo!\n[calm] Un exagente retirado solo quiere pasar tiempo con su hija adolescente.\n[playful] Ella le ruega que la deje viajar a París con una amiga... y él, a regañadientes, acepta.\n[shouting] ¡Recién llegando, la secuestran mientras habla con él por teléfono!\n[tense] Y él le dice a los secuestradores: tengo habilidades muy especiales... y te voy a encontrar.\n[excited] Vuela a París y sigue cada pista: una chamarra, una foto, un mafioso tras otro.\n[angry] Nadie lo detiene: ni la mafia, ni la policía, ni un viejo amigo que lo traiciona.\n[tense] Descubre que la van a vender en una subasta en un yate de lujo.\n[shouting] ¡Se mete al yate, acaba con todos y la rescata!\n[happy] De regreso en casa, hasta le consigue conocer a su cantante favorita.\n[curious] ¿Quién es el mejor papá del cine? Te leo.",
"fondos":{"A":"a cozy suburban living room with family photos","B":"a busy airport arrivals hall","C":"a fancy paris apartment with a big window and the city outside","D":"dark paris streets at night with neon lights","E":"a luxury yacht on a river at night with lights"},
"escenas":[E("Búsqueda implacable","D","a serious tough dad in a dark jacket holding a phone to his ear, intense eyes","in_fast","aparece"),
E("Un exagente","A","a tough dad in a sweater smiling awkwardly at his teen daughter who is looking at her phone","in","luz"),
E("Ella le ruega","A","a teen girl begging with puppy eyes, a worried dad crossing his arms","in","nervio"),
C("Recién llegando","a teen girl hiding under a bed in a fancy paris apartment talking on a phone, shadows of men entering the room, scared face","in","temblor"),
E("Y él le dice","A","a tough dad talking on the phone with a terrifying calm face, dramatic light","in","nervio"),
E("Vuela a París","D","a tough dad holding a pink jacket and a photo, determined face","in","luz"),
E("Nadie lo detiene","D","a tough dad in a dark jacket punching a goofy gangster, comedic action","in_fast","temblor"),
E("Descubre que","E","a tough dad sneaking on a yacht deck at night, determined face","in","nervio"),
E("Se mete","E","a tough dad hugging his crying teen daughter on a yacht at night","in_fast","luz"),
E("De regreso","A","a happy teen girl meeting a glamorous pop singer, her proud dad smiling behind","out","luz")]})

save({"id":"P40","slug":"el_origen","titulo":"El origen en 45 segundos 🌀💤","cierre":"¿EL TROMPO SE CAYÓ? | COMENTA","publicar":"2027-01-07 14:00",
"narracion":"[excited] El origen en cuarenta y cinco segundos. Spoiler: nadie sabe si sigue soñando.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un ladrón se mete en los sueños de la gente para robar sus secretos.\n[tense] Pero le ofrecen un trabajo imposible: no robar una idea... sino sembrarla.\n[playful] Arma su equipo: una arquitecta de sueños, un falsificador y un químico.\n[excited] Se meten a soñar dentro de un sueño, dentro de otro sueño.\n[shouting] Una camioneta cae de un puente, un pasillo da vueltas sin gravedad, y una fortaleza en la nieve.\n[sad] Pero el fantasma de su esposa aparece y les sabotea todo.\n[tense] Bajan hasta el limbo, un sueño sin fondo, y logran sembrar la idea.\n[happy] Despiertan, él por fin vuelve a casa con sus hijos.\n[curious] Gira su trompo para comprobar si es real... y la peli se corta antes de que caiga.\n[curious] ¿Tú crees que el trompo se cayó? Te leo.",
"fondos":{"A":"a fancy dreamlike city folding over itself into the sky","B":"a hotel hallway spinning with no gravity","C":"a snowy mountain fortress","D":"a rainy city street with a bridge","E":"a sunny family house garden"},
"escenas":[E("El origen","A","a serious thief in a suit spinning a small top on a table, mysterious face","in_fast","aparece"),
E("Un ladrón","A","a thief in a suit and a sleeping businessman connected by wires to a silver briefcase, sneaky face","in","nervio"),
E("Pero le ofrecen","A","a rich businessman offering a deal handshake to a surprised thief in a suit","in","luz"),
E("Arma su equipo","A","a team of a young architect girl, a charming forger, a nerdy chemist and a calm partner posing proudly","in","luz"),
C("Se meten","a group of people in suits sleeping inside a van that falls off a bridge in the rain while a city folds in the sky above, dreamlike","in_fast","temblor"),
E("Una camioneta","B","a man in a suit fighting while floating in a spinning hotel hallway, comedic","in_fast","temblor"),
E("Pero el fantasma","C","a sad elegant woman ghost appearing in the snow, a shocked thief in a suit","in","aparece"),
E("Bajan hasta","A","a thief in a suit and an architect girl walking in a crumbling dream city, amazed","in","luz"),
E("Despiertan","E","a happy thief hugging his two little kids in a garden","in","luz"),
E("Gira su trompo","E","a small metal top spinning on a table, a thief looking at it nervously","out","nervio")]})

save({"id":"P41","slug":"soldado_ryan","titulo":"Rescatando al soldado Ryan en 45 segundos 🪖🎖️","cierre":"¿TE LO GANASTE? | COMENTA","publicar":"2027-01-07 20:00",
"narracion":"[excited] Rescatando al soldado Ryan en cuarenta y cinco segundos. Spoiler: lo salvan... pero el capitán no.\n[excited] ¡Esto es Spoilerazo!\n[tense] Segunda Guerra Mundial: miles de soldados desembarcan bajo fuego enemigo.\n[sad] En la oficina descubren algo terrible: tres hermanos murieron, y su mamá recibirá tres cartas el mismo día.\n[curious] El cuarto hermano sigue vivo, perdido en Francia. Hay que traerlo a casa.\n[playful] Un capitán y siete soldados van por él... aunque no les hace gracia arriesgarse por un solo hombre.\n[sad] En el camino van perdiendo compañeros.\n[surprised] Por fin lo encuentran... ¡y no se quiere ir! No va a abandonar a sus amigos que cuidan un puente.\n[tense] Así que se quedan a defender el puente con él.\n[sad] El capitán, herido, le dice sus últimas palabras: gánatelo.\n[sad] Años después, Ryan ya viejito visita su tumba y pregunta si fue un buen hombre.\n[curious] ¿Lloraste con este final? Te leo.",
"fondos":{"A":"a stormy beach with old landing boats and smoke, no flags","B":"an old army office with typewriters and letters","C":"green french countryside fields with a farmhouse","D":"a ruined small french town with a stone bridge","E":"a peaceful cemetery with rows of white crosses on green grass at sunset"},
"escenas":[E("Rescatando","C","a brave chibi soldier captain in a helmet with a tired kind face, holding a map","in_fast","aparece"),
C("Segunda Guerra","cute chibi soldiers in helmets running out of landing boats on a smoky stormy beach, dramatic but not gory","in_fast","temblor"),
E("En la oficina","B","a sad secretary holding three letters, a general with a sad face","in","luz"),
E("El cuarto","B","a general pointing at a map with determination","in","nervio"),
E("Un capitán","C","a captain and seven chibi soldiers marching in a field, grumpy funny faces","in","luz"),
E("En el camino","C","sad chibi soldiers taking off their helmets, sad faces","in","luz"),
E("Por fin","D","a young soldier refusing with crossed arms, a surprised captain facing him","in","nervio"),
E("Así que","D","chibi soldiers behind sandbags guarding a stone bridge, determined faces","in","temblor"),
E("El capitán","D","a wounded tired captain sitting against a wall speaking to a young soldier, emotional","in","luz"),
E("Años después","E","an old man in a jacket kneeling at a white cross, his family behind him, emotional","out","luz")]})

save({"id":"P42","slug":"diablo_viste_a_la_moda","titulo":"El diablo viste a la moda en 45 segundos 👠☕","cierre":"¿AGUANTARÍAS A ESA JEFA? | COMENTA","publicar":"2027-01-08 14:00",
"narracion":"[excited] El diablo viste a la moda en cuarenta y cinco segundos. Spoiler: avienta el celular a una fuente.\n[excited] ¡Esto es Spoilerazo!\n[curious] Una periodista que no sabe nada de moda consigue trabajo como asistente de la jefa de una revista.\n[sarcastic] Y la jefa es una pesadilla: le avienta el abrigo y le pide cosas imposibles, ¡como un libro que ni se ha publicado!\n[sad] Nada es suficiente.\n[happy] Hasta que cambia: ropa de diseñador, tacones... la asistente perfecta.\n[sad] Pero descuida a sus amigos y a su novio.\n[curious] La jefa se la lleva a París, en lugar de su compañera.\n[tense] Ahí ve cómo la jefa traiciona a su mejor amigo... y se da cuenta de que se está volviendo igual.\n[shouting] Así que avienta el celular a una fuente... ¡y renuncia!\n[happy] Consigue trabajo en un periódico... y la jefa, desde su coche, le sonríe.\n[curious] ¿Tú aguantarías a esa jefa? Te leo.",
"fondos":{"A":"a sleek white fashion magazine office with big windows","B":"a busy new york street with a coffee shop","C":"an elegant paris street at night with the city lights","D":"a beautiful paris square with a fountain"},
"escenas":[E("El diablo","A","a terrifying elegant boss lady with white hair and dark sunglasses, sly smile","in_fast","aparece"),
E("Una periodista","A","a sweet young woman in a frumpy sweater holding a notebook, nervous smile","in","luz"),
E("Y la jefa","A","an elegant boss lady throwing her coat at a shocked assistant juggling coffees","in_fast","temblor"),
E("Nada es","B","a tired young assistant running with many coffee cups and bags, sweaty","in","nervio"),
E("Hasta que","B","a confident young woman in designer clothes and high heels striking a pose","in","luz"),
E("Pero descuida","B","a sad boyfriend and friends waiting with a birthday cake, a busy young woman on her phone","in","nervio"),
C("La jefa","an elegant boss lady and a stylish young assistant stepping out of a car at a glamorous paris fashion show at night, cameras flashing","in","luz"),
E("Ahí ve","C","a stylish young woman with a shocked face looking at something, hand on mouth","in","nervio"),
E("Así que","D","a happy free young woman throwing a phone into a fountain, laughing","in_fast","luz"),
E("Consigue","B","a young woman in simple clothes waving, an elegant boss lady in a car smiling slightly","out","luz")]})
