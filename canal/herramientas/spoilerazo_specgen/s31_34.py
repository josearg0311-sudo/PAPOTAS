import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}


save({"id":"P31","slug":"la_terminal","titulo":"La terminal en 45 segundos ✈️🧳","cierre":"¿AGUANTARÍAS UN AEROPUERTO? | COMENTA","publicar":"2027-01-02 20:00",
"narracion":"[excited] La terminal en cuarenta y cinco segundos. Spoiler: vive meses en un aeropuerto.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un señor aterriza en Nueva York... justo cuando hay un golpe de estado en su país.\n[sad] Su pasaporte ya no sirve: no puede entrar, ni regresar a casa.\n[playful] Así que vive en el aeropuerto: duerme en las sillas y junta monedas de los carritos para comer.\n[sarcastic] El jefe de seguridad quiere deshacerse de él a toda costa.\n[happy] Pero él se hace amigo de todos los trabajadores... y hasta remodela una pared gratis.\n[happy] Se enamora de una sobrecargo que siempre está de paso.\n[curious] Y guarda una lata misteriosa que nunca suelta.\n[tense] Cuando la guerra termina, por fin puede salir... aunque el jefe lo amenaza.\n[happy] La lata tenía autógrafos de jazz de su papá. Consigue el último... y regresa a casa.\n[curious] ¿Sobrevivirías en un aeropuerto? Te leo.",
"fondos":{"A":"a huge busy airport terminal with big windows and planes outside","B":"an airport gate waiting area at night with rows of chairs","C":"an airport food court with fast food counters, no logos","D":"a snowy new york street at night with a jazz club entrance, no text"},
"escenas":[E("La terminal","A","a friendly man in a wrinkled suit with a big suitcase and a mysterious tin can, confused face","in_fast","aparece"),
E("Un señor","A","a friendly man in a wrinkled suit looking at a tv screen in shock, holding a passport","in","temblor"),
E("Su pasaporte","A","a friendly man in a suit and a stern airport officer stamping a red rejected seal on his passport","in","nervio"),
C("Así que vive","a friendly man in a suit sleeping on a row of airport chairs at night, collecting coins from luggage carts, eating crackers","in","luz"),
E("El jefe","A","a stern airport security chief in a uniform with a mustache watching with binoculars, suspicious face","in","nervio"),
E("Pero él se hace","C","a friendly man in a suit painting a wall with happy airport workers cheering","in","luz"),
E("Se enamora","B","a friendly man in a suit offering a flower to a pretty flight attendant","in","luz"),
E("Y guarda","B","a friendly man hugging a small tin can tightly, mysterious face","in","luz"),
E("Cuando la guerra","A","a friendly man in a suit walking out the airport doors, workers cheering, golden light","in_fast","luz"),
E("La lata","D","a happy man in a coat in the snow holding an autograph paper, a jazz musician with a saxophone smiling","out","luz")]})

save({"id":"P32","slug":"et","titulo":"E.T. en 45 segundos 👽🚲","cierre":"¿TENDRÍAS UN AMIGO ALIEN? | COMENTA","publicar":"2027-01-03 14:00",
"narracion":"[excited] E.T. en cuarenta y cinco segundos. Spoiler: las bicis vuelan.\n[excited] ¡Esto es Spoilerazo!\n[curious] Una nave espacial se va de prisa... y deja olvidado a un pequeño extraterrestre.\n[playful] Un niño lo encuentra en su patio, lo atrae con dulces y lo esconde en su clóset, entre los peluches.\n[happy] Se vuelven mejores amigos, y descubren algo raro: lo que siente uno, lo siente el otro.\n[playful] Hasta se emborrachan juntos sin estar en el mismo lugar.\n[sad] El extraterrestre solo quiere una cosa: llamar a casa.\n[sad] Pero se enferma, y el gobierno llega con trajes espaciales a llevárselo.\n[shouting] Parece que muere, el niño llora... ¡pero revive!\n[excited] Los niños escapan con él en bicicleta, la policía los rodea... ¡y las bicis salen volando!\n[sad] Llega su nave, se despide del niño: \"Siempre estaré aquí\"... y se va.\n[curious] ¿Lloraste con el final? Te leo.",
"fondos":{"A":"a misty forest at night with a glowing round spaceship taking off","B":"a messy suburban kid bedroom with a closet full of stuffed animals","C":"a suburban backyard at night with a shed","D":"a suburban street at sunset with houses","E":"a forest clearing at night with stars and a landed glowing spaceship"},
"escenas":[E("E.T. en","D","a cute little original alien with big round eyes and blue skin riding in the basket of a kid bike, happy face","in_fast","aparece"),
E("Una nave","A","a cute little alien with big round eyes and blue skin waving desperately at a departing spaceship","in","luz"),
E("Un niño","B","a little boy hiding a cute little blue alien among stuffed animals in a closet, finger on lips","in","nervio"),
E("Se vuelven","B","a little boy and a cute little blue alien laughing together, glowing fingertip touching","in","luz"),
E("Hasta se emborrachan","B","a cute little blue alien wobbling dizzy with swirly eyes holding a soda can, comedic","in","nervio"),
E("El extraterrestre","C","a cute little blue alien pointing at the stars, sad hopeful eyes","in","luz"),
E("Pero se enferma","D","men in white hazmat suits arriving at a suburban house, a little boy shocked","in","temblor"),
E("Parece que muere","B","a cute little blue alien waking up with a glowing heart in his chest, a boy crying with joy","in_fast","luz"),
C("Los niños escapan","a group of kids on bicycles flying into the orange sunset sky above a suburban street, a cute little blue alien in a basket, police cars below","in_fast","temblor"),
E("Llega su nave","E","a cute little blue alien hugging a little boy goodbye in front of a glowing spaceship, teary eyes","out","luz")]})

save({"id":"P33","slug":"mision_rescate","titulo":"Misión rescate en 45 segundos 🥔🚀","cierre":"¿SOBREVIVIRÍAS EN MARTE? | COMENTA","publicar":"2027-01-03 20:00",
"narracion":"[excited] Misión rescate en cuarenta y cinco segundos. Spoiler: sobrevive en Marte cultivando papas.\n[excited] ¡Esto es Spoilerazo!\n[tense] En una tormenta en Marte, un astronauta sale volando y sus compañeros lo dan por muerto.\n[shouting] ¡Pero sigue vivo! Y solo en todo el planeta.\n[curious] Tiene comida para unos cuantos meses... y el rescate tardará cuatro años.\n[playful] Así que se pone a cultivar papas con, eh... abono hecho por él mismo.\n[sarcastic] Y solo tiene la música disco de su comandante para escuchar. Pobrecito.\n[excited] La NASA descubre que está vivo y planea rescatarlo.\n[tense] Pero su base explota, pierde sus papas, y la nave de comida falla.\n[excited] Al final, su tripulación regresa por él. Él despega en una nave sin techo...\n[shouting] ...y se impulsa rompiendo su traje para volar como superhéroe. ¡Y lo atrapan en el aire!\n[curious] ¿Cuánto durarías tú en Marte? Te leo.",
"fondos":{"A":"a red dusty mars landscape with a huge dust storm","B":"a small white base habitat on mars with solar panels","C":"inside a small mars habitat greenhouse full of potato plants","D":"a busy space agency control room with big screens, no text","E":"outer space above red mars with a spaceship"},
"escenas":[E("Misión rescate","C","a happy astronaut in an orange suit holding up a potato proudly, big grin","in_fast","aparece"),
E("En una tormenta","A","an astronaut in a white suit flying away in a red dust storm, screaming","in_fast","polvo"),
E("Pero sigue","A","an astronaut in a white suit waking up alone in red sand, shocked face","in","temblor"),
E("Tiene comida","B","an astronaut in an orange suit counting a few food packets, worried face","in","nervio"),
C("Así que se pone","a happy astronaut in an orange suit planting potatoes in a small mars greenhouse, holding his nose, comedic","in","luz"),
E("Y solo tiene","B","an astronaut in an orange suit dancing disco with a sad face, a small radio","in","nervio"),
E("La NASA","D","excited scientists in a control room cheering and hugging","in","luz"),
E("Pero su base","B","an astronaut in an orange suit covered in soot after an explosion, hair sticking up, comedic","in_fast","temblor"),
E("Al final","E","an astronaut in a white suit floating in space using air from his glove like a jetpack, determined","in_fast","derecha"),
E("...y se impulsa","E","two astronauts hugging while floating in space, joyful","out","luz")]})

save({"id":"P34","slug":"rocky","titulo":"Rocky en 45 segundos 🥊🏆","cierre":"¿EL MEJOR FINAL? | COMENTA","publicar":"2027-01-04 14:00",
"narracion":"[excited] Rocky en cuarenta y cinco segundos. Spoiler: pierde la pelea... y aun así gana.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un boxeador de barrio, sin dinero y sin suerte, cobra deudas para un prestamista... pero es demasiado bueno para romperle los dedos a nadie.\n[curious] De repente, el campeón mundial necesita un rival... y lo escoge a él, porque sí.\n[playful] Mientras, intenta conquistar a una chica súper tímida de la tienda de mascotas.\n[excited] Y entrena como loco: golpea carne en una congeladora, bebe huevos crudos...\n[shouting] ...¡y sube corriendo las escaleras del museo!\n[tense] Llega la pelea. Nadie cree en él, ni él mismo. Todos esperan que caiga en el primer round.\n[shouting] ¡Pero aguanta los quince rounds, todo golpeado!\n[sad] Pierde por decisión de los jueces.\n[happy] Pero no le importa: solo grita el nombre de su novia... ¡Adriana!\n[curious] ¿Cuál es tu película de box favorita? Te leo.",
"fondos":{"A":"a cold gritty city neighborhood street in winter","B":"a small pet shop with puppies and turtles","C":"a meat freezer room with hanging pieces of meat","D":"big stone museum stairs at sunrise with the city behind","E":"a boxing ring with bright lights and a cheering crowd"},
"escenas":[E("Rocky en","E","a tough boxer with a bruised face raising his gloves in victory, exhausted happy face","in_fast","aparece"),
E("Un boxeador","A","a tough boxer in a leather jacket and a hat walking in the cold street, sad face","in","luz"),
E("De repente","E","a flashy champion boxer in shiny shorts pointing at a surprised tough boxer","in","temblor"),
E("Mientras","B","a shy young woman with glasses blushing, a tough boxer smiling awkwardly holding a turtle","in","luz"),
E("Y entrena","C","a tough boxer in a red hoodie punching a piece of meat in a freezer, breath steam","in","temblor"),
C("y sube corriendo","a tough boxer in a red hoodie raising his arms triumphantly at the top of big stone museum stairs at sunrise, city behind","in_fast","luz"),
E("Llega la pelea","E","a tough boxer and a flashy champion facing each other in the ring, intense faces","in","temblor"),
E("Pero aguanta","E","a bruised tough boxer refusing to fall, wobbling but standing, determined","in_fast","temblor"),
E("Pierde por","E","a referee raising the arm of the flashy champion, both boxers exhausted","in","nervio"),
E("Pero no le importa","E","a bruised tough boxer hugging a shy young woman in the ring, crowd cheering","out","luz")]})
