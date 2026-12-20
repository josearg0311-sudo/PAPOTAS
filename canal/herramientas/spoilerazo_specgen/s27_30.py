import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}


save({"id":"P27","slug":"mujer_bonita","titulo":"Mujer bonita en 45 segundos 💃🛍️","cierre":"¿CUENTO DE HADAS? | COMENTA","publicar":"2026-12-31 20:00",
"narracion":"[excited] Mujer bonita en cuarenta y cinco segundos. Spoiler: él sube por la escalera de incendios con flores.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un millonario de negocios se pierde en la ciudad con un coche que no sabe manejar.\n[playful] Una chica alegre y muy directa lo ayuda a llegar a su hotel.\n[happy] Él le ofrece quedarse una semana con él para acompañarlo a sus cenas de negocios.\n[sad] En una tienda elegante la tratan mal por su ropa y la corren.\n[sarcastic] Al día siguiente regresa con bolsas de compras de miles de dólares: \"Gran error. Enorme\".\n[happy] Ella le enseña a disfrutar la vida: caminar descalzo en el pasto, ir a la ópera.\n[tense] Pero la semana termina, y él no se atreve a decir que la quiere.\n[excited] Al final, él llega en limusina, sube por la escalera de incendios con flores...\n[happy] ...y se rescatan el uno al otro.\n[curious] ¿Te gustan los finales de cuento? Te leo.",
"fondos":{"A":"a glamorous city boulevard at night with palm trees and neon lights","B":"a luxury hotel penthouse suite","C":"a fancy elegant clothing boutique","D":"a sunny city park with green grass","E":"an old brick apartment building with a metal fire escape"},
"escenas":[E("Mujer bonita","E","a businessman in a suit climbing a fire escape holding a bouquet of roses in his teeth, a happy young woman waiting at the top","in_fast","aparece"),
E("Un millonario","A","a nervous businessman in a suit stuck in a small sports car, grinding the gears, sweating","in","nervio"),
E("Una chica alegre","A","a cheerful young woman with curly red hair, denim jacket and sneakers, giving directions with a big smile","in","luz"),
E("Él le ofrece","B","a businessman in a suit and a cheerful curly haired young woman shaking hands on a deal in a hotel suite","in","luz"),
E("En una tienda","C","two snobby saleswomen with noses up pointing at the door, a curly haired young woman sad","in","nervio"),
C("Al día siguiente","a confident curly haired young woman in an elegant dress carrying many shopping bags, smirking at two shocked snobby saleswomen in a fancy boutique","in_fast","temblor"),
E("Ella le enseña","D","a businessman barefoot on the grass laughing with a curly haired young woman","in","luz"),
E("Pero la semana","B","a sad businessman looking out a window, a curly haired young woman packing a suitcase behind him","in","luz"),
E("Al final","E","a businessman in a suit waving roses out of a white limousine sunroof, honking happily","in_fast","derecha"),
E("...y se rescatan","E","a businessman and a curly haired young woman kissing on a fire escape, roses, little hearts","out","luz")]})

save({"id":"P28","slug":"interestelar","titulo":"Interestelar en 45 segundos 🚀🕳️","cierre":"¿ENTENDISTE EL FINAL? | COMENTA","publicar":"2027-01-01 14:00",
"narracion":"[excited] Interestelar en cuarenta y cinco segundos. Spoiler: el fantasma de su hija... era él.\n[excited] ¡Esto es Spoilerazo!\n[sad] En el futuro, la Tierra se está muriendo: tormentas de polvo y ya casi no hay comida.\n[curious] Un expiloto y su hija descubren unas coordenadas secretas en el polvo de su cuarto.\n[excited] Lo llevan a una base escondida, y lo mandan al espacio a buscar un planeta nuevo.\n[sad] Se despide de su hija, que se queda furiosa.\n[shouting] Cruzan un agujero de gusano y llegan a un planeta con olas gigantes.\n[sad] Una hora ahí son siete años en la Tierra. Cuando regresan a la nave, pasaron veintitrés años.\n[tense] Al final se lanza a un agujero negro... y aparece detrás del librero de su hija, en el pasado.\n[shouting] ¡Él era el fantasma que le mandaba mensajes!\n[happy] Ella resuelve el problema, salva a la humanidad, y él la ve ya de viejita.\n[curious] ¿Te explotó la cabeza? Te leo.",
"fondos":{"A":"a dusty farmhouse in the middle of a cornfield under a huge dust storm","B":"outer space with a giant glowing wormhole and stars","C":"an alien ocean planet with a gigantic tidal wave","D":"a magical tunnel of glowing bookshelves floating in space","E":"a futuristic space station hospital room with a window to space"},
"escenas":[E("Interestelar","B","a brave astronaut in a white space suit floating in space, amazed face","in_fast","aparece"),
E("En el futuro","A","a farmer dad and his little daughter covering their faces from a dust storm","in","polvo"),
E("Un expiloto","A","a little girl and her farmer dad looking at lines of dust on the floor, curious faces","in","luz"),
E("Lo llevan","B","a small white spaceship launching into space, flames","in_fast","temblor"),
E("Se despide","A","an angry little girl crossing her arms, her dad in a space suit sad","in","luz"),
C("Cruzan un agujero","astronauts in white space suits running in panic on shallow water as a gigantic tidal wave rises behind them on an alien planet","in_fast","temblor"),
E("Una hora ahí","E","an astronaut crying in front of a video screen, shocked sad face","in","luz"),
E("Al final","D","an astronaut floating among glowing bookshelves, touching a book","in","luz"),
E("Él era","D","an astronaut tapping a glowing watch with a determined face, golden light","in","temblor"),
E("Ella resuelve","E","an old lady in a hospital bed smiling at a young astronaut holding her hand","out","luz")]})

save({"id":"P29","slug":"el_efecto_mariposa","titulo":"El efecto mariposa en 45 segundos 🦋📓","cierre":"¿QUÉ CAMBIARÍAS? | COMENTA","publicar":"2027-01-01 20:00",
"narracion":"[excited] El efecto mariposa en cuarenta y cinco segundos. Spoiler: cada vez que arregla algo, lo empeora.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un chavo descubre que si lee sus viejos diarios... ¡puede regresar al pasado!\n[sad] De niño le pasaron cosas horribles a él y a sus amigos, y quiere arreglarlas.\n[happy] Cambia un recuerdo, despierta en otra vida, y ahora es popular y anda con su amor de la infancia.\n[shouting] ¡Pero su mejor amigo terminó en el hospital!\n[tense] Lo vuelve a intentar... y ahora él está en la cárcel.\n[shouting] Otra vez... ¡y ahora él no tiene brazos!\n[sad] Cada cambio arruina la vida de alguien más.\n[sad] Al final se da cuenta: todo sale bien solo si ella nunca lo conoce.\n[sad] Regresa al día en que se conocieron de niños... y la aleja para siempre.\n[curious] ¿Cambiarías algo de tu pasado? Te leo.",
"fondos":{"A":"a messy college dorm room with piles of old notebooks","B":"a quiet suburban street with houses in the 90s","C":"a fancy college campus with a fountain","D":"a white hospital hallway","E":"a busy city street crossing at sunset"},
"escenas":[E("El efecto mariposa","A","a young man holding a glowing old notebook, magic butterflies flying out of it, amazed face","in_fast","aparece"),
E("Un chavo","A","a young man reading an old notebook while the room spins around him in a magic swirl","in","temblor"),
E("De niño","B","three scared little kids hiding behind a fence, worried faces","in","nervio"),
E("Cambia un recuerdo","C","a happy young man in a college sweater hugging a pretty young woman, both laughing","in","luz"),
E("Pero su mejor amigo","D","a young man in shock in a hospital hallway, hands on head","in_fast","temblor"),
E("Lo vuelve","D","a young man in an orange jumpsuit looking very confused, butterflies around him","in","nervio"),
C("Otra vez","a young man waking up in a hospital bed screaming in shock, a swirl of magic butterflies and notebook pages flying around the room","in_fast","temblor"),
E("Cada cambio","A","a tired young man surrounded by many floating glowing notebooks, sad face","in","luz"),
E("Al final","B","a little boy waving goodbye sadly to a little girl walking away, butterflies","in","luz"),
E("Regresa al día","E","a young man and a young woman walking past each other on a busy street without noticing, a butterfly between them","out","luz")]})

save({"id":"P30","slug":"tiburon","titulo":"Tiburón en 45 segundos 🦈🌊","cierre":"¿VOLVERÍAS AL MAR? | COMENTA","publicar":"2027-01-02 14:00",
"narracion":"[excited] Tiburón en cuarenta y cinco segundos. Spoiler: van a necesitar un barco más grande.\n[excited] ¡Esto es Spoilerazo!\n[tense] En un pueblo de playa, un tiburón gigante empieza a atacar a los bañistas.\n[curious] El jefe de policía quiere cerrar la playa.\n[sarcastic] Pero el alcalde dice que no, porque se acaba el verano y se pierde el dinero del turismo. Gran idea.\n[shouting] ¡Y el tiburón vuelve a atacar el fin de semana más lleno!\n[excited] Así que el jefe, un experto en tiburones y un pescador loco salen a cazarlo.\n[shouting] Cuando por fin lo ven, es enorme: ¡vamos a necesitar un barco más grande!\n[tense] El tiburón hunde el barco poco a poco y el pescador no la libra.\n[excited] El jefe, subido en el mástil que se hunde, le dispara al tanque de oxígeno en la boca del tiburón...\n[shouting] ¡Y explota!\n[curious] ¿Te volverías a meter al mar? Te leo.",
"fondos":{"A":"a sunny crowded beach town with umbrellas and a pier","B":"a small town hall office with a big window to the beach","C":"a small old fishing boat on the open sea","D":"a sinking fishing boat on a calm sea at sunset"},
"escenas":[E("Tiburón en","C","a giant cartoon shark with a huge goofy grin jumping out of the water, comedic","in_fast","aparece"),
E("En un pueblo","A","a cartoon shark fin circling near a beach, swimmers running out of the water screaming, comedic","in","temblor"),
E("El jefe","A","a worried police chief with glasses holding a whistle and a closed beach sign without text","in","nervio"),
E("Pero el alcalde","B","a greedy mayor in a loud suit with anchors on it, rubbing his hands with a fake smile","in","nervio"),
E("Y el tiburón","A","a crowd of beach tourists running and screaming in panic, a giant shark fin behind them, comedic","in_fast","temblor"),
E("Así que el jefe","C","a police chief, a nerdy young shark expert with glasses and a grumpy old fisherman with a beard on a small boat","in","derecha"),
C("Cuando por fin","a police chief throwing fish bait from a small boat and a giant cartoon shark rising out of the water behind him, the chief backing up in shock, comedic","in_fast","temblor"),
E("El tiburón hunde","D","a grumpy old fisherman holding on to a tilting boat, splash","in","temblor"),
E("El jefe, subido","D","a police chief climbing the mast of a sinking boat, aiming with one eye closed, determined","in","nervio"),
E("Y explota","D","a giant cartoon splash of water and fireworks in the sea, a police chief cheering","out","temblor")]})
