import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}



save({"id":"P56","slug":"atrapame_si_puedes","titulo":"Atrápame si puedes en 45 segundos ✈️💸","cierre":"¿EL MEJOR ESTAFADOR? | COMENTA","publicar":"2027-01-15 14:00",
"narracion":"[excited] Atrápame si puedes en cuarenta y cinco segundos. Spoiler: el agente que lo persigue termina siendo su jefe.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un chavo de dieciséis años se escapa de casa cuando sus papás se divorcian.\n[playful] Sin dinero, se pone un uniforme de piloto... ¡y viaja gratis por todo el mundo!\n[sarcastic] Falsifica cheques y se hace pasar por piloto, doctor y hasta abogado. Millones de dólares.\n[tense] Un agente del FBI muy serio lo persigue por todos lados.\n[playful] Y cada Navidad, el chavo le llama por teléfono... porque no tiene a nadie más.\n[surprised] Lo acorralan en un hotel, y él se le escapa diciendo que es del servicio secreto.\n[shouting] Al final, lo atrapan en Francia, y lo meten a la cárcel.\n[happy] Pero el agente lo saca... para que trabaje con él atrapando falsificadores.\n[curious] ¿Sabías que es una historia real? Te leo.",
"fondos":{"A":"a retro 1960s airport terminal","B":"a cozy suburban family house in the 1960s","C":"a fancy 1960s hotel hallway","D":"a 1960s office with filing cabinets and phones","E":"a small french village printing house at night"},
"escenas":[E("Atrápame","A","a charming young man in a retro airline pilot uniform winking, money flying, original design","in_fast","aparece"),
E("Un chavo","B","a sad teen boy with a suitcase walking away from a house, parents arguing behind","in","luz"),
E("Sin dinero","A","a charming young man in a retro pilot uniform walking with flight attendants, proud","in","luz"),
E("Falsifica","D","a sneaky young man changing costumes quickly: doctor coat, pilot hat and lawyer suit, checks flying","in_fast","nervio"),
E("Un agente","D","a serious agent in a grey suit and hat with glasses, frowning, holding a magnifying glass","in","nervio"),
C("Y cada","a lonely young man in a suit on a phone in a hotel room at christmas, and a serious agent in a grey suit on a phone in an office, split screen","in","luz"),
E("Lo acorralan","C","a calm young man in a suit showing a fake badge to a confused agent with a gun","in","nervio"),
E("Al final","E","a young man with a messy beard surrounded by french police, shocked face","in_fast","temblor"),
E("Pero el","D","a serious agent and a young man in suits shaking hands, smiling","out","luz")]})

save({"id":"P57","slug":"marley_y_yo","titulo":"Marley y yo en 45 segundos 🐶💛","cierre":"¿TU PERRO ES ASÍ? | COMENTA","publicar":"2027-01-15 20:00",
"narracion":"[excited] Marley y yo en cuarenta y cinco segundos. Spoiler: Marley muere de viejito, y todos lloramos.\n[excited] ¡Esto es Spoilerazo!\n[happy] Unos recién casados adoptan un cachorrito labrador para practicar antes de tener bebés.\n[sarcastic] Pero Marley es el peor perro del mundo: se come los muebles, el sillón y hasta un collar de oro.\n[playful] Lo corren de la escuela de entrenamiento, y le tiene pánico a las tormentas.\n[curious] El papá, que es periodista, empieza a escribir una columna sobre sus desastres... ¡y se vuelve un éxito!\n[happy] Llegan los hijos, se mudan, y Marley crece con ellos.\n[sad] Pasan los años, y Marley ya está viejito, cansado y enfermo.\n[sad] Una noche, en el veterinario, el papá lo abraza y le dice que es el mejor perro del mundo.\n[sad] Lo despiden en el jardín, bajo un árbol, toda la familia junta.\n[curious] ¿Tu perro es así de travieso? Te leo.",
"fondos":{"A":"a sunny florida house backyard with palm trees","B":"a messy living room with destroyed sofa cushions","C":"a dog training class in a park","D":"a calm veterinary clinic room at night","E":"a peaceful garden with a big tree at sunset"},
"escenas":[E("Marley y yo","A","a goofy yellow labrador dog with his tongue out, running happily","in_fast","aparece"),
E("Unos recién","A","a happy young couple holding a cute yellow labrador puppy","in","luz"),
E("Pero Marley","B","a goofy yellow labrador chewing a sofa cushion, feathers flying, guilty face","in_fast","temblor"),
E("Lo corren","C","a strict dog trainer lady pointing angrily at a goofy yellow labrador jumping on her","in_fast","nervio"),
E("El papá","B","a dad typing happily on a typewriter, a yellow labrador on his lap","in","luz"),
E("Llegan los","A","a happy family with three little kids playing with a yellow labrador","in","luz"),
E("Pasan los","A","an old tired yellow labrador with a grey muzzle lying down","in","luz"),
E("Una noche","D","a dad hugging an old yellow labrador, tears in his eyes","in","luz"),
C("Lo despiden","a family of a mom, dad and three kids standing sadly together under a big tree in a garden at sunset, a small stone, flowers","out","luz")]})

save({"id":"P58","slug":"gladiador","titulo":"Gladiador en 45 segundos ⚔️🏛️","cierre":"¿EL MEJOR FINAL? | COMENTA","publicar":"2027-01-16 14:00",
"narracion":"[excited] Gladiador en cuarenta y cinco segundos. Spoiler: mata al emperador... y muere en la arena.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un general romano gana todas las batallas, y el viejo emperador quiere dejarle el poder a él.\n[angry] Pero el hijo del emperador, celoso, mata a su propio papá y se queda con el trono.\n[sad] Manda matar al general y a su familia. Él escapa... pero llega tarde a su casa.\n[sad] Lo capturan y lo venden como esclavo para pelear como gladiador.\n[shouting] Gana pelea tras pelea, hasta llegar al Coliseo de Roma.\n[surprised] Ahí se quita el casco: soy el general... y tendré mi venganza.\n[tense] El emperador, cobarde, lo apuñala antes de pelear con él en la arena.\n[shouting] Pero aun herido, el general le gana... ¡y lo derrota frente a todo Roma!\n[sad] Después cae, y se reúne con su familia en el más allá.\n[curious] ¿Mejor final de película? Te leo.",
"fondos":{"A":"an ancient roman battlefield in a misty forest","B":"an ancient roman military tent with candles","C":"a burning countryside farmhouse with wheat fields","D":"a huge ancient roman colosseum arena with sand and crowd","E":"a golden wheat field at sunset"},
"escenas":[E("Gladiador","D","a tough roman gladiator with short hair and armor holding a sword, determined, original design","in_fast","aparece"),
E("Un general","A","a brave roman general in armor raising a sword, soldiers cheering","in_fast","temblor"),
E("Pero el hijo","B","a jealous young roman prince in a fancy toga with an evil grin, crown of leaves","in","nervio"),
E("Manda matar","C","a sad roman general in armor kneeling in front of a burning house, crying","in","luz"),
E("Lo capturan","D","a sad roman man in chains being sold, merchants pointing","in","nervio"),
C("Gana pelea","a tough roman gladiator fighting other gladiators in a huge ancient colosseum arena, crowd cheering","in_fast","temblor"),
E("Ahí se quita","D","a tough gladiator holding his helmet, glaring at a shocked young emperor in a toga","in","temblor"),
E("El emperador","D","a sneaky young emperor in a toga hiding a dagger, evil face","in","nervio"),
E("Pero aun","D","a wounded tough gladiator standing victorious with a sword, crowd amazed","in_fast","temblor"),
E("Después cae","E","a gladiator walking peacefully through a golden wheat field, touching the wheat","out","luz")]})

save({"id":"P59","slug":"nosotros_los_nobles","titulo":"Nosotros los Nobles en 45 segundos 💸🌮","cierre":"¿TU PAPÁ HARÍA ESTO? | COMENTA","publicar":"2027-01-16 20:00",
"narracion":"[excited] Nosotros los Nobles en cuarenta y cinco segundos. Spoiler: todo era mentira para enseñarles a trabajar.\n[excited] ¡Esto es Spoilerazo!\n[sarcastic] Un millonario tiene tres hijos mimados: un flojo, una fiestera y un soñador.\n[angry] Harto, finge que lo investigan y que perdieron todo su dinero.\n[playful] Se esconden en una casa vieja y abandonada... y por primera vez, los hijos tienen que trabajar.\n[playful] Uno de chofer de micro, otra de mesera, y el más chico de empleado en un banco.\n[sad] Al principio todo les sale terrible y lloran de frustración.\n[happy] Pero poco a poco aprenden el valor del esfuerzo y se vuelven más unidos.\n[surprised] Hasta que descubren que su papá les mintió todo el tiempo.\n[angry] Furiosos, se van... pero al final entienden que lo hizo por ellos.\n[happy] Y deciden seguir trabajando, como una familia de verdad.\n[curious] ¿Tu papá haría algo así? Te leo.",
"fondos":{"A":"a luxury mexican mansion living room","B":"an old abandoned dusty house with cobwebs","C":"a busy mexico city street with a green microbus","D":"a cozy mexican taco restaurant"},
"escenas":[E("Nosotros","A","a rich mexican dad with grey hair and a mustache in a suit and three spoiled young adult kids, original design","in_fast","aparece"),
E("Un millonario","A","three spoiled young adults: a lazy guy on a sofa, a party girl with sunglasses and a guy with a guitar","in","nervio"),
E("Harto","A","an angry rich dad with a mustache pretending to cry with fake tears, sneaky face","in","nervio"),
E("Se esconden","B","three spoiled young adults screaming in horror at a dusty old house with cobwebs","in_fast","temblor"),
C("Uno de","a spoiled young man driving a green microbus full of people on a busy mexico city street, sweaty and confused","in_fast","temblor"),
E("Al principio","D","a crying waitress young woman dropping plates of tacos, a mess","in","nervio"),
E("Pero poco","B","three young adult siblings hugging and laughing in an old house","in","luz"),
E("Hasta que","A","three shocked young adults looking at a smiling rich dad with a mustache","in_fast","temblor"),
E("Furiosos","B","three angry young adults with crossed arms, then softening faces","in","luz"),
E("Y deciden","D","a happy mexican family of a dad and three young adults working together in a taco restaurant","out","luz")]})

save({"id":"P60","slug":"la_vida_de_pi","titulo":"La vida de Pi en 45 segundos 🐯🛶","cierre":"¿CUÁL VERSIÓN CREES? | COMENTA","publicar":"2027-01-17 14:00",
"narracion":"[excited] La vida de Pi en cuarenta y cinco segundos. Spoiler: quizá el tigre nunca existió.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un chavo de la India crece en el zoológico de su familia.\n[happy] Un día, su papá decide mudarse a Canadá con todos los animales en un barco.\n[shouting] Pero una tormenta hunde el barco... ¡y él sobrevive en un bote salvavidas!\n[tense] El problema: en el bote también va un tigre de bengala enorme.\n[playful] Hace una balsa aparte, pesca para el tigre... y poco a poco lo entrena.\n[surprised] Llegan a una isla mágica llena de suricatas... que de noche se come a la gente.\n[sad] Después de doscientos días, llegan a México. El tigre se va a la selva sin voltear.\n[surprised] Los investigadores no le creen, así que les cuenta otra versión, sin animales... mucho más oscura.\n[curious] Y les pregunta: ¿cuál historia prefieren? ¿Tú cuál crees? Te leo.",
"fondos":{"A":"a colorful indian zoo with palm trees","B":"a stormy dark ocean with huge waves and lightning","C":"a calm endless blue ocean with a starry sky","D":"a strange green island full of meerkats","E":"a mexican beach next to a jungle"},
"escenas":[E("La vida","C","a skinny teen boy with dark hair in a lifeboat looking at a huge bengal tiger, scared and amazed, original design","in_fast","aparece"),
E("Un chavo","A","a skinny indian boy with dark hair feeding a giraffe and smiling","in","luz"),
E("Un día","A","a happy indian family with a dad, mom and two boys waving next to animals in crates","in","luz"),
C("Pero una tormenta","a big cargo ship sinking in a stormy dark ocean with huge waves and lightning, a small orange lifeboat falling","in_fast","temblor"),
E("El problema","C","a terrified skinny teen boy on a lifeboat edge, a huge bengal tiger roaring","in_fast","temblor"),
E("Hace una","C","a skinny teen boy on a tiny raft holding a fish toward a huge bengal tiger, brave face","in","nervio"),
E("Llegan a","D","a skinny teen boy surrounded by hundreds of cute meerkats standing up","in","luz"),
E("Después de","E","a huge bengal tiger walking into the jungle, a thin teen boy crying on the sand","in","luz"),
E("Los investigadores","E","two confused investigators in suits with notebooks listening to a thin young man in a hospital bed","out","nervio")]})

save({"id":"P61","slug":"twister","titulo":"Twister en 45 segundos 🌪️🐄","cierre":"¿PERSEGUIRÍAS UN TORNADO? | COMENTA","publicar":"2027-01-17 20:00",
"narracion":"[excited] Twister en cuarenta y cinco segundos. Spoiler: se meten dentro del tornado... y sobreviven.\n[excited] ¡Esto es Spoilerazo!\n[sad] De niña, una chava ve cómo un tornado se lleva a su papá.\n[curious] Ya grande, es científica y persigue tornados para estudiarlos.\n[playful] Su casi exesposo llega solo a que le firme el divorcio... con su nueva novia.\n[curious] Pero ella tiene una máquina con miles de sensores para meter dentro de un tornado.\n[shouting] Y se avecina la peor tormenta en años, así que él se suma a la persecución.\n[surprised] Ven volar coches, casas... ¡y hasta una vaca!\n[tense] La novia, asustada, se va. Y un científico rival muere por no hacerles caso.\n[shouting] Al final, se amarran a un tubo en un granero... y el tornado más fuerte pasa encima de ellos.\n[happy] Sobreviven, los sensores funcionan... y deciden no divorciarse.\n[curious] ¿Tú perseguirías un tornado? Te leo.",
"fondos":{"A":"an old farmhouse in a field under a dark stormy sky","B":"a straight country road with dark tornado clouds","C":"wide open farmland with a huge tornado","D":"an old wooden barn interior with pipes"},
"escenas":[E("Twister","C","a brave woman storm chaser with a ponytail and a cap holding a big device, wind blowing, original design","in_fast","aparece"),
E("De niña","A","a scared little girl in pajamas hugging her mom in a storm cellar, wind blowing","in","temblor"),
E("Ya grande","B","a brave woman storm chaser with a ponytail standing next to a pickup truck, excited face","in","luz"),
E("Su casi","B","a handsome man with papers and a pretty woman in a fancy outfit, confused faces","in","nervio"),
E("Pero ella","B","a woman storm chaser showing a big barrel machine with tiny silver ball sensors","in","luz"),
E("Y se avecina","B","a storm chaser team driving a pickup truck very fast, screaming happily","in_fast","temblor"),
C("Ven volar","a pickup truck on a country road under a huge tornado with cars, houses and a cow flying in the air","in_fast","temblor"),
E("La novia","B","a pretty woman in a fancy outfit running away scared, hair messed by wind","in_fast","nervio"),
E("Al final","D","a man and a woman storm chaser tied with belts to a pipe, hair blowing wildly, screaming","in_fast","temblor"),
E("Sobreviven","A","a muddy man and woman storm chaser hugging happily, sun breaking through clouds","out","luz")]})
