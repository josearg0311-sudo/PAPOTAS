import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}



save({"id":"P51","slug":"matilda","titulo":"Matilda en 45 segundos 📚✨","cierre":"¿QUÉ PODER QUERRÍAS? | COMENTA","publicar":"2027-01-12 20:00",
"narracion":"[excited] Matilda en cuarenta y cinco segundos. Spoiler: la maestra la adopta.\n[excited] ¡Esto es Spoilerazo!\n[sad] Una niña genio que lee libros gordísimos vive con unos papás que solo ven la tele.\n[playful] El papá, un vendedor de coches tramposo, ni la deja leer.\n[tense] La mandan a una escuela con una directora gigante y malvada... que avienta a los niños por las trenzas.\n[happy] Pero su maestra es dulce y buenísima.\n[surprised] Un día, Matilda descubre que puede mover cosas con la mente.\n[curious] Y se entera de que la directora le robó la casa y la herencia a su maestra.\n[shouting] Así que entrena su poder... ¡y la asusta haciéndose pasar por un fantasma con un gis flotando!\n[happy] La directora huye para siempre, y los niños hacen fiesta.\n[sad] Sus papás tienen que huir de la policía... y le dejan firmar la adopción con su maestra.\n[curious] ¿Qué poder querrías tú? Te leo.",
"fondos":{"A":"a messy tacky living room with a big old tv","B":"a gloomy strict old school hallway","C":"a sunny cozy classroom with drawings","D":"a big school playground with a lawn","E":"a cute cottage garden with flowers"},
"escenas":[E("Matilda","C","a small smart girl with a brown bob and a red ribbon holding a big book, objects floating around her","in_fast","aparece"),
E("Una niña","A","a small smart girl with a brown bob reading a huge book, lazy parents eating junk food in front of a tv","in","luz"),
E("El papá","A","a sleazy dad with a mustache in a loud checkered suit snatching a book, angry","in","nervio"),
E("La mandan","D","a giant mean school principal woman in a green uniform spinning a girl by her braids, comedic","in_fast","temblor"),
E("Pero su","C","a sweet young teacher in a cardigan smiling kindly","in","luz"),
E("Un día","A","a small girl with a brown bob staring hard, a glass of water floating, amazed face","in","luz"),
E("Y se entera","E","a sweet young teacher crying softly, a small girl with a brown bob comforting her","in","luz"),
C("Así que","a giant mean school principal woman screaming in terror in a classroom while a piece of chalk floats and writes on the blackboard by itself, kids amazed","in_fast","temblor"),
E("La directora","D","happy kids cheering and throwing papers in the air","in_fast","luz"),
E("Sus papás","E","a small girl with a brown bob hugging a sweet young teacher, a car speeding away","out","luz")]})

save({"id":"P52","slug":"los_juegos_del_hambre","titulo":"Los juegos del hambre en 45 segundos 🏹🔥","cierre":"¿SOBREVIVIRÍAS? | COMENTA","publicar":"2027-01-13 14:00",
"narracion":"[excited] Los juegos del hambre en cuarenta y cinco segundos. Spoiler: ganan dos, gracias a unas moras.\n[excited] ¡Esto es Spoilerazo!\n[tense] En un país dividido en distritos pobres, cada año sortean a dos jóvenes por distrito para pelear a muerte en televisión.\n[sad] Sale elegida una niña pequeña... y su hermana mayor, experta con el arco, se ofrece en su lugar.\n[curious] Con ella va el hijo del panadero, que lleva años enamorado de ella.\n[tense] En la arena, todos se cazan entre sí, y hasta les mandan bolas de fuego.\n[sad] Se hace amiga de una niña pequeña... que muere en sus brazos.\n[surprised] Cambian las reglas: pueden ganar dos del mismo distrito. Así que se une al panadero, que está herido.\n[shouting] Al final, ¡cambian las reglas otra vez: solo uno!\n[tense] Ella saca unas moras venenosas, para comérselas juntos... y los organizadores, asustados, los declaran ganadores a los dos.\n[curious] ¿Tú sobrevivirías? Te leo.",
"fondos":{"A":"a poor grey coal mining village square with a stage","B":"a wild dark green forest","C":"a futuristic arena forest with fire balls falling from the sky","D":"a forest river with a cave"},
"escenas":[E("Los juegos","B","a brave teen girl with a long side braid aiming a bow and arrow, original design","in_fast","aparece"),
E("En un país","A","scared teens in grey clothes standing in rows, a stage with a big glass bowl","in","nervio"),
E("Sale elegida","A","a brave teen girl with a long side braid raising her hand, protecting a crying little sister","in_fast","temblor"),
E("Con ella","A","a shy blond teen boy with flour on his shirt holding a loaf of bread, blushing","in","luz"),
C("En la arena","a brave teen girl with a long side braid running through a forest while big fire balls fall from the sky, flames","in_fast","temblor"),
E("Se hace amiga","B","a sad teen girl with a long side braid kneeling with flowers, tears in her eyes","in","luz"),
E("Cambian las","D","a teen girl with a braid helping a hurt blond teen boy in a cave","in","luz"),
E("Al final","C","a shocked teen girl with a braid and a blond teen boy back to back, surprised faces","in_fast","temblor"),
E("Ella saca","D","a teen girl with a braid and a blond boy holding dark berries in their hands, tense faces","out","nervio")]})

save({"id":"P53","slug":"hitch","titulo":"Hitch en 45 segundos 💘😅","cierre":"¿CONSEJO DE AMOR? | COMENTA","publicar":"2027-01-13 20:00",
"narracion":"[excited] Hitch en cuarenta y cinco segundos. Spoiler: el experto en amor termina enamorado.\n[excited] ¡Esto es Spoilerazo!\n[playful] Un tipo cobra por enseñar a los hombres a conquistar a la mujer de sus sueños.\n[curious] Su nuevo cliente es un contador torpísimo, enamorado de una millonaria famosa.\n[happy] Le enseña a bailar, a besar... y... ¡funciona!\n[playful] Mientras, el experto intenta conquistar a una periodista de chismes... y todo le sale fatal.\n[surprised] En una cita come mariscos, y se le hincha toda la cara por alergia.\n[tense] Pero la periodista descubre a qué se dedica, y lo publica. Todos creen que es un estafador.\n[sad] La millonaria deja al contador, y la periodista lo deja a él.\n[shouting] El contador le demuestra a su amada que la quiere de verdad... ¡y ella regresa!\n[happy] Y el experto corre tras la periodista, y por fin la conquista.\n[curious] ¿Cuál es tu mejor consejo de amor? Te leo.",
"fondos":{"A":"a fancy new york street at night with lights","B":"a stylish modern apartment","C":"a fancy restaurant","D":"a busy newspaper office"},
"escenas":[E("Hitch","A","a charming smooth man in a slick suit winking with a red rose, original design","in_fast","aparece"),
E("Un tipo","B","a charming man in a suit teaching a shy guy with a notebook, confident pose","in","luz"),
E("Su nuevo","A","a clumsy chubby accountant with glasses tripping, drooling at an elegant rich lady","in","nervio"),
E("Le enseña","B","a charming man and a clumsy chubby accountant with glasses doing funny dance moves","in_fast","temblor"),
E("Mientras","C","an elegant woman journalist laughing at a nervous charming man in a suit","in","luz"),
E("En una cita","C","a charming man in a suit with a hugely swollen allergic face and lips, shocked","in_fast","temblor"),
E("Pero la periodista","D","an angry woman journalist typing fast on a computer, newspapers flying","in","nervio"),
E("La millonaria","A","a sad clumsy accountant with glasses and a sad charming man sitting on a bench in the rain","in","luz"),
E("El contador","A","a clumsy chubby accountant with glasses kissing an elegant rich lady, hearts around","in","luz"),
C("Y el experto","a charming man in a suit hugging an elegant woman journalist on a busy new york street at night, city lights, hearts","out","luz")]})

save({"id":"P54","slug":"top_gun","titulo":"Top Gun en 45 segundos ✈️😎","cierre":"¿TE GUSTARÍA VOLAR? | COMENTA","publicar":"2027-01-14 14:00",
"narracion":"[excited] Top Gun en cuarenta y cinco segundos. Spoiler: su mejor amigo muere, pero él gana.\n[excited] ¡Esto es Spoilerazo!\n[playful] Un piloto de caza muy arrogante y su copiloto, su mejor amigo, entran a la escuela de los mejores pilotos de la Marina.\n[playful] Ahí todos compiten por ser el número uno, y él rompe todas las reglas volando.\n[happy] Se enamora de su instructora, y su rival lo odia por imprudente.\n[sad] En un ejercicio, su avión pierde el control y su amigo sale disparado... y muere.\n[sad] Destrozado, piensa en dejarlo todo.\n[curious] Pero recuerda que su papá también era piloto, y decide volver a volar.\n[shouting] En una misión real, aparecen aviones enemigos, y él salva a su rival.\n[happy] Al final, el rival lo abraza: puedes ser mi compañero cuando quieras.\n[curious] ¿Tú te subirías a un caza? Te leo.",
"fondos":{"A":"a navy aircraft carrier deck at sunset, no logos","B":"a pilot classroom with a big chalkboard","C":"a sky full of clouds seen from above","D":"a beach volleyball court at sunset"},
"escenas":[E("Top Gun","A","a cocky young pilot with aviator sunglasses in an olive flight suit with a helmet, smirking, original design","in_fast","aparece"),
E("Un piloto","A","a cocky pilot with sunglasses and a funny mustached copilot friend high fiving in flight suits","in","luz"),
C("Ahí todos","grey fighter jets doing crazy fast stunts in the sky above clouds, no logos","in_fast","temblor"),
E("Se enamora","B","a cocky pilot with sunglasses blushing at a pretty blonde instructor, a rival pilot frowning","in","luz"),
E("En un ejercicio","C","two pilots ejecting from a spinning jet with parachutes, scared faces","in_fast","temblor"),
E("Destrozado","A","a sad young pilot sitting alone holding a dog tag, tears","in","luz"),
E("Pero recuerda","B","a young pilot looking at an old photo of a pilot, determined face","in","luz"),
E("En una misión","C","a determined pilot in a cockpit giving thumbs up, jets flying","in_fast","temblor"),
E("Al final","A","two rival pilots hugging on a carrier deck, crew cheering","out","luz")]})

save({"id":"P55","slug":"hachiko","titulo":"Hachiko en 45 segundos 🐕🚉","cierre":"¿LLORASTE? | COMENTA","publicar":"2027-01-14 20:00",
"narracion":"[excited] Hachiko en cuarenta y cinco segundos. Spoiler: lo espera diez años.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un profesor encuentra en la estación de tren un cachorrito perdido.\n[happy] Su esposa no lo quiere, pero el perrito se gana a toda la familia.\n[happy] Cada mañana, el perro acompaña al profesor a la estación... y cada tarde lo espera para regresar juntos.\n[sad] Un día, el profesor sufre un ataque en plena clase... y ya nunca regresa.\n[sad] Pero el perro sigue yendo a la estación todos los días, a la misma hora, a esperarlo.\n[sad] Pasan los años, la nieve, la lluvia. La familia se muda... y él se escapa para volver a la estación.\n[happy] La gente del pueblo lo cuida y lo alimenta.\n[sad] Ya viejito, muere ahí... soñando que por fin su dueño llega por él.\n[curious] ¿Sabías que es una historia real? Te leo.",
"fondos":{"A":"a small town train station platform","B":"a cozy small wooden house garden","C":"a university classroom","D":"a small town train station platform covered in snow"},
"escenas":[E("Hachiko","A","a loyal fluffy cream colored akita dog sitting and waiting, hopeful eyes","in_fast","aparece"),
E("Un profesor","A","a kind middle aged professor with glasses holding a tiny cream puppy, amazed","in","luz"),
E("Su esposa","B","a grumpy wife with crossed arms, then smiling at a cute cream puppy","in","luz"),
C("Cada mañana","a kind professor with glasses walking happily with a fluffy cream akita dog to a small town train station, morning light","in","luz"),
E("Un día","C","a kind professor with glasses holding his chest, falling, students shocked","in_fast","temblor"),
E("Pero el perro","A","a fluffy cream akita dog sitting alone waiting, looking at the train","in","luz"),
E("Pasan los años","D","an older fluffy cream akita dog sitting in the snow waiting, snowflakes","in","luz"),
E("La gente","A","kind townspeople feeding and petting a fluffy cream akita dog","in","luz"),
E("Ya viejito","D","an old cream akita dog sleeping peacefully, a ghostly kind professor reaching for him","out","luz")]})
