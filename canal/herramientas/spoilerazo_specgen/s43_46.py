import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}



save({"id":"P43","slug":"recordando_titanes","titulo":"Recordando a los Titanes en 45 segundos 🏈🤝","cierre":"¿EL MEJOR EQUIPO DEL CINE? | COMENTA","publicar":"2027-01-08 20:00",
"narracion":"[excited] Recordando a los Titanes en cuarenta y cinco segundos. Spoiler: ganan... juntos.\n[excited] ¡Esto es Spoilerazo!\n[curious] Estados Unidos, 1971. Juntan a una escuela de blancos con una de negros... y le dan el equipo de fútbol americano a un entrenador negro.\n[tense] Nadie lo quiere: ni los papás, ni el pueblo, ni los jugadores, que no se pueden ni ver.\n[angry] Así que se los lleva a un campamento y los obliga a convivir, compartir cuarto y conocerse.\n[happy] Poco a poco se hacen amigos... ¡y empiezan a ganar todo!\n[sad] Pero el capitán del equipo sufre un accidente y queda en silla de ruedas.\n[excited] Aun así, el equipo llega a la final del campeonato estatal.\n[shouting] ¡Y la ganan, con todo el pueblo unido en las gradas!\n[happy] Ya no eran blancos y negros: eran los Titanes.\n[curious] ¿Cuál es tu película de deportes favorita? Te leo.",
"fondos":{"A":"an american high school football field in the 1970s with bleachers","B":"a summer training camp with cabins in the woods","C":"a hospital room with flowers","D":"a packed stadium at night with lights and confetti"},
"escenas":[E("Recordando","D","a proud football team in red and white uniforms of different races hugging, cheering","in_fast","aparece"),
E("Estados Unidos","A","a strict kind coach with a whistle and a cap standing in front of a school, determined face","in","luz"),
E("Nadie lo quiere","A","two groups of teen football players glaring at each other with crossed arms, grumpy faces","in","nervio"),
E("Así que","B","a strict coach with a whistle shouting at tired teen football players running","in","temblor"),
C("Poco a poco","teen football players of different races laughing and singing together around a campfire at a summer camp in the woods","in","luz"),
E("Pero el capitán","C","a teen football captain in a wheelchair smiling bravely, his best friend beside him","in","luz"),
E("Aun así","A","a football team running onto the field determined, a coach cheering","in_fast","temblor"),
E("Y la ganan","D","a football team lifting a big trophy, confetti falling, happy faces","in_fast","luz"),
E("Ya no eran","D","two teen best friends of different races hugging in football uniforms","out","luz")]})

save({"id":"P44","slug":"karate_kid","titulo":"Karate Kid en 45 segundos 🥋🦩","cierre":"¿APRENDERÍAS KARATE ASÍ? | COMENTA","publicar":"2027-01-09 14:00",
"narracion":"[excited] Karate Kid en cuarenta y cinco segundos. Spoiler: gana con una patada de grulla.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un chavo se muda a California y una pandilla de karatecas lo agarra de bajada.\n[shouting] Una noche lo acorralan... ¡y el viejito de mantenimiento de su edificio los derrota a todos!\n[curious] El señor resulta ser un maestro de karate, y acepta entrenarlo para un torneo.\n[sarcastic] Pero en vez de karate, lo pone a encerar coches, lijar el piso y pintar la cerca. Uf.\n[surprised] Hasta que descubre que cada movimiento era una técnica de defensa.\n[excited] Llega el torneo, y va ganando pelea tras pelea.\n[tense] En la semifinal le lastiman la pierna a propósito. Casi no puede ni pararse.\n[shouting] En la final, se para en un pie, como grulla... ¡y le da la patada ganadora!\n[happy] Gana el torneo, y el rival le entrega el trofeo.\n[curious] ¿Tú aprenderías karate encerando coches? Te leo.",
"fondos":{"A":"a sunny california beach at sunset","B":"a small backyard japanese garden with a bonsai tree and old cars","C":"a karate tournament arena with a mat and crowd","D":"an apartment building courtyard at night"},
"escenas":[E("Karate Kid","C","a skinny teen boy in a white karate uniform standing on one leg like a crane, arms up, focused","in_fast","aparece"),
E("Un chavo","A","a skinny teen boy with sand on his face, bullies in black karate outfits laughing","in","nervio"),
E("Una noche","D","a small old handyman with a calm face doing karate moves against teen bullies falling down, comedic","in_fast","temblor"),
E("El señor","B","a small wise old man with a headband bowing to a skinny teen boy","in","luz"),
E("Pero en vez","B","a tired skinny teen boy waxing an old car in circles, sweaty, a wise old man watching","in","nervio"),
E("Hasta que","B","a skinny teen boy blocking punches perfectly, amazed face, a proud old man","in","luz"),
C("Llega el torneo","a skinny teen boy in a white karate uniform fighting at a karate tournament arena, crowd cheering","in_fast","temblor"),
E("En la semifinal","C","a skinny teen boy holding his hurt leg in pain, worried face","in","nervio"),
E("En la final","C","a skinny teen boy doing a high flying crane kick at a surprised opponent in black","in_fast","temblor"),
E("Gana el torneo","C","a happy teen boy lifted in the air holding a trophy, a wise old man smiling","out","luz")]})

save({"id":"P45","slug":"un_sueno_posible","titulo":"Un sueño posible en 45 segundos 🏈🏠","cierre":"¿HISTORIA REAL MÁS BONITA? | COMENTA","publicar":"2027-01-09 20:00",
"narracion":"[excited] Un sueño posible en cuarenta y cinco segundos. Spoiler: termina en la liga profesional.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un chavo gigante, tímido y sin casa, camina solo bajo el frío una noche de lluvia.\n[curious] Una mamá rica y decidida lo ve, frena el coche... y lo lleva a dormir a su casa.\n[happy] Una noche se vuelve para siempre: la familia lo adopta.\n[playful] Lo meten al equipo de fútbol americano, pero el gigante no quiere tacklear a nadie.\n[curious] Hasta que la mamá le explica: protege al mariscal como proteges a tu familia.\n[shouting] ¡Y se vuelve imparable!\n[tense] Le llueven becas, pero investigan si la familia lo adoptó solo para mandarlo a su universidad.\n[happy] Él responde: los elegí porque son mi familia.\n[excited] Y años después, es elegido en el draft de la liga profesional.\n[curious] ¿Sabías que es una historia real? Te leo.",
"fondos":{"A":"a rainy cold city street at night","B":"a big cozy luxury family house living room","C":"a high school american football field with bleachers on a sunny day","D":"a big professional football draft stage with lights, no logos"},
"escenas":[E("Un sueño","D","a huge gentle teen boy in a suit smiling shyly holding a football","in_fast","aparece"),
E("Un chavo","A","a huge shy teen boy walking alone in the rain in a t-shirt, sad face","in","luz"),
E("Una mamá","A","a determined blonde mom in a fancy coat waving at a huge shy teen boy, kind face","in","luz"),
E("Una noche","B","a happy family of a mom, dad, little boy and teen girl hugging a huge shy teen boy","in","luz"),
E("Lo meten","C","a huge teen boy in a football uniform not wanting to push anyone, shy face","in","nervio"),
E("Hasta que","C","a determined blonde mom talking seriously to a huge teen football player","in","luz"),
C("Y se vuelve","a huge teen football player pushing many rival players away to protect his teammate on a sunny football field, crowd cheering","in_fast","temblor"),
E("Le llueven","B","a stern investigator lady with papers questioning a nervous huge teen boy","in","nervio"),
E("Él responde","B","a huge teen boy hugging his adoptive mom, emotional","in","luz"),
E("Y años después","D","a huge young man in a suit holding up a jersey on a stage, his family cheering","out","luz")]})

save({"id":"P46","slug":"sexto_sentido","titulo":"Sexto sentido en 45 segundos 👻🔮","cierre":"¿TE LO ESPERABAS? | COMENTA","publicar":"2027-01-10 14:00",
"narracion":"[excited] Sexto sentido en cuarenta y cinco segundos. Spoiler: el doctor estaba muerto todo el tiempo.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un psicólogo infantil recibe un disparo de un antiguo paciente en su propia casa.\n[curious] Un año después, intenta ayudar a un niño muy raro, que vive asustado.\n[tense] El niño por fin le confiesa su secreto: veo gente muerta... y no saben que están muertos.\n[curious] El doctor le aconseja: escúchalos, quizá necesitan ayuda.\n[sad] Y así ayuda a una niña fantasma a revelar que su mamá la envenenaba.\n[happy] El niño, ya sin miedo, le cuenta a su mamá un mensaje de su abuela... y las dos lloran juntas.\n[sad] El doctor llega a casa con su esposa, que nunca le contesta.\n[shouting] Y se da cuenta: ¡él murió aquella noche del disparo!\n[sad] Se despide de su esposa... y por fin descansa.\n[curious] ¿Te esperabas ese final? Te leo.",
"fondos":{"A":"a cozy old house living room at night with soft lamps","B":"an old church with candles","C":"a kid bedroom at night with a tent made of blankets","D":"a car stuck in traffic on a city street"},
"escenas":[E("Sexto sentido","C","a pale scared little boy hiding in a blanket tent with a flashlight, big eyes","in_fast","aparece"),
E("Un psicólogo","A","a kind psychologist in a sweater with a shocked face holding his stomach, dramatic","in_fast","temblor"),
E("Un año después","B","a kind psychologist in a coat sitting with a pale little boy on a church bench","in","luz"),
E("El niño por fin","C","a pale little boy whispering a secret under a blanket, scared eyes","in","nervio"),
E("El doctor","B","a kind psychologist in a coat talking calmly to a little boy","in","luz"),
E("Y así ayuda","C","a pale little ghost girl with a sad face handing a small box to a little boy","in","aparece"),
E("El niño, ya","D","a little boy and his mom crying and hugging inside a car","in","luz"),
E("El doctor llega","A","a kind psychologist in a coat looking at his sleeping wife on a couch, confused","in","luz"),
C("Y se da cuenta","a shocked psychologist in a coat realizing something terrible in a dark living room, a golden ring rolling on the floor, eerie blue light","in_fast","temblor"),
E("Se despide","A","a glowing peaceful psychologist ghost touching the cheek of his sleeping wife, gentle smile","out","luz")]})
