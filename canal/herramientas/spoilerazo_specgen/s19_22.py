import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}


save({"id":"P19","slug":"como_perder_a_un_hombre","titulo":"Cómo perder a un hombre en 10 días en 45 segundos 💔😂","cierre":"¿QUIÉN GANÓ? | COMENTA","publicar":"2026-12-27 20:00",
"narracion":"[excited] Cómo perder a un hombre en diez días, en cuarenta y cinco segundos. Spoiler: ninguno pierde... bueno, sí.\n[excited] ¡Esto es Spoilerazo!\n[curious] Una periodista tiene que escribir un artículo: cómo hacer que un chavo la deje en diez días.\n[playful] Y un publicista apuesta que puede enamorar a cualquier mujer en diez días.\n[sarcastic] Adivina a quién escogen los dos.\n[shouting] Ella se vuelve la novia más intensa del mundo: le llena el depa de peluches, le pone un perro feo y le arruina la noche de cartas.\n[tense] Pero él aguanta todo... porque si la pierde, pierde la apuesta.\n[happy] Entonces conocen a sus familias... y se enamoran de verdad.\n[sad] En una fiesta se descubre todo y los dos se sienten traicionados.\n[excited] Al final, él la persigue en moto, detiene su taxi en el puente...\n[happy] ...y se besan.\n[curious] ¿Quién era peor, él o ella? Te leo.",
"fondos":{"A":"a busy magazine office with desks and big windows","B":"a cozy bachelor apartment living room","C":"a fancy cocktail party in a penthouse at night","D":"a family backyard barbecue on a sunny island","E":"a big city bridge at night with car lights"},
"escenas":[E("Cómo perder","B","a flirty young woman in a yellow dress and a smug young man in a suit, both pointing at each other with sneaky grins","in_fast","aparece"),
E("Una periodista","A","a young woman journalist typing on a laptop with an evil scheming smile","in","luz"),
E("Y un publicista","C","a confident young man in a suit shaking hands on a bet with two coworkers, cocky smile","in","derecha"),
E("Adivina a quién","C","a young woman and a young man meeting at a party, both with sneaky plotting eyes","in","nervio"),
C("Ella se vuelve","a young man in shock in his apartment completely filled with pink teddy bears and plants, a tiny ugly dog barking at him, his girlfriend smiling sweetly","in_fast","temblor"),
E("Pero él aguanta","B","a young man forcing a huge fake smile while his girlfriend hugs him too tight, sweat drops","in","nervio"),
E("Entonces conocen","D","a young couple laughing together playing cards with a big funny family","in","luz"),
E("En una fiesta","C","a young woman and a young man arguing angrily at a party, sad faces","in","temblor"),
E("Al final","E","a young man on a motorcycle stopping a yellow taxi on a bridge, a young woman looking out the window with teary eyes","in_fast","derecha"),
E("...y se besan","E","a young couple kissing on a bridge at night, little hearts around them","out","luz")]})

save({"id":"P20","slug":"mentiroso_mentiroso","titulo":"Mentiroso, mentiroso en 45 segundos 🤥⚖️","cierre":"¿PODRÍAS NO MENTIR? | COMENTA","publicar":"2026-12-28 14:00",
"narracion":"[excited] Mentiroso, mentiroso en cuarenta y cinco segundos. Spoiler: no puede mentir ni tantito.\n[excited] ¡Esto es Spoilerazo!\n[playful] Un abogado gana todos sus casos... porque miente muchísimo.\n[sad] Pero siempre le falla a su hijo, y hasta se pierde su cumpleaños.\n[curious] Así que el niño pide un deseo: que su papá no pueda mentir por un día.\n[shouting] ¡Y se cumple!\n[playful] Ahora dice todo lo que piensa: a su jefe, a sus compañeros... ¡y a todo el juzgado!\n[tense] Y justo ese día tiene el caso más importante de su carrera.\n[excited] Sin mentir, encuentra la forma de ganar... diciendo la verdad.\n[sad] Pero se da cuenta de que lo que de verdad le importa es su hijo.\n[shouting] ¡Así que persigue un avión en una escalera de aeropuerto para alcanzarlo!\n[happy] Se reconcilian y pasan el cumpleaños juntos.\n[curious] ¿Aguantarías un día sin mentir? Te leo.",
"fondos":{"A":"a fancy law office with wooden desk and bookshelves","B":"a cozy kid bedroom at night with a birthday cake and candles","C":"a classic wooden courtroom","D":"a big airport runway with a parked airplane","E":"a happy family living room with birthday balloons"},
"escenas":[E("Mentiroso","C","a goofy lawyer in a suit covering his mouth with both hands, eyes wide in panic","in_fast","aparece"),
E("Un abogado","A","a goofy lawyer in a suit with crossed fingers behind his back and a huge fake smile","in","luz"),
E("Pero siempre","B","a sad little boy alone in front of a birthday cake waiting","in","luz"),
E("Así que el niño","B","a little boy blowing out birthday candles with eyes closed, magic sparkles","in","luz"),
E("Ahora dice","A","a goofy lawyer in a suit yelling uncontrollably at his shocked boss, hands flailing","in_fast","nervio"),
C("Y justo ese día","a goofy lawyer in a suit fighting with himself in a courtroom, twisting his own face, a judge and a jury shocked","in_fast","temblor"),
E("Sin mentir","C","a goofy lawyer in a suit raising his fists in victory, golden confetti","in","luz"),
E("Así que persigue","D","a goofy lawyer riding a runaway airport stairs truck chasing an airplane, screaming","in_fast","derecha"),
E("Se reconcilian","E","a happy dad and his little son hugging with birthday party hats, laughing","out","luz")]})

save({"id":"P21","slug":"volver_a_los_17","titulo":"Volver a los 17 en 45 segundos 🏀⏪","cierre":"¿VOLVERÍAS A LOS 17? | COMENTA","publicar":"2026-12-28 20:00",
"narracion":"[excited] Volver a los diecisiete en cuarenta y cinco segundos. Spoiler: vuelve a la prepa... y con sus propios hijos.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un señor de treinta y siete años está amargado: su esposa lo quiere dejar y sus hijos lo ignoran.\n[curious] Un viejito misterioso le dice que si pudiera, volvería a empezar.\n[shouting] ¡Y de repente vuelve a tener diecisiete años!\n[playful] Se inscribe en la prepa... ¡en el mismo salón que sus hijos!\n[happy] Defiende a su hijo de los abusones y lo mete al equipo de básquet.\n[tense] Pero su hija adolescente... se enamora de él. Súper incómodo.\n[sad] Y en el divorcio, le habla a su esposa como el chavo enamorado que era.\n[excited] Al final juega el partido, se da cuenta de que su familia es lo más importante...\n[happy] ...y vuelve a ser adulto para recuperar a su esposa.\n[curious] ¿Qué cambiarías si volvieras a los diecisiete? Te leo.",
"fondos":{"A":"a messy suburban house kitchen","B":"a high school hallway with lockers","C":"a high school basketball gym with bleachers","D":"a school bridge over a river at night with rain","E":"a quiet family court room"},
"escenas":[E("Volver a los","C","a grumpy middle aged man turning into a cool teenager in a magic swirl, both versions surprised","in_fast","aparece"),
E("Un señor","A","a grumpy tired middle aged man in a wrinkled shirt, wife and two teens ignoring him","in","nervio"),
E("Un viejito","D","a mysterious old janitor with a kind magical smile holding a mop, sparkles","in","luz"),
C("Y de repente","a middle aged man transforming into a teenager in a swirl of magic water and light on a bridge at night, shocked face","in_fast","temblor"),
E("Se inscribe","B","a cool teenage boy in a hoodie walking down a school hallway with confidence, students staring","in","derecha"),
E("Defiende a su hijo","B","a cool teenage boy protecting a shy skinny teen boy from a big bully, heroic pose","in","temblor"),
E("Pero su hija","B","a teenage girl with heart eyes staring at a cool teenage boy who looks horrified","in","nervio"),
E("Y en el divorcio","E","a cool teenage boy giving a heartfelt speech to a surprised woman, emotional","in","luz"),
E("Al final juega","C","a teenage boy in a basketball uniform walking away from the game smiling, crowd cheering","in_fast","luz"),
E("...y vuelve","D","a middle aged man and his wife hugging happily, warm glow","out","luz")]})

save({"id":"P22","slug":"piratas_del_caribe","titulo":"Piratas del Caribe en 45 segundos 🏴‍☠️💀","cierre":"¿TE UNIRÍAS A LOS PIRATAS? | COMENTA","publicar":"2026-12-29 14:00",
"narracion":"[excited] Piratas del Caribe en cuarenta y cinco segundos. Spoiler: los malos son esqueletos.\n[excited] ¡Esto es Spoilerazo!\n[playful] Un pirata excéntrico llega a un puerto... en un barco que se está hundiendo.\n[tense] Esa noche, unos piratas atacan el pueblo y secuestran a la hija del gobernador.\n[curious] Ella tiene un medallón de oro que ellos necesitan para romper una maldición.\n[excited] Un herrero enamorado de ella se une al pirata para rescatarla.\n[shouting] ¡Y descubren que los piratas malos, a la luz de la luna, son esqueletos!\n[sarcastic] Sí, no pueden morir. Muy justo todo.\n[tense] La maldición solo se rompe devolviendo todas las monedas... con sangre del herrero.\n[excited] En la batalla final, nuestro pirata también se vuelve inmortal y pelea contra el capitán malo.\n[happy] Rompen la maldición, el capitán cae... y la chica se queda con el herrero.\n[curious] ¿Serías pirata? Te leo.",
"fondos":{"A":"a sunny caribbean port with old stone fort and ships","B":"a pirate ship deck at night with full moon","C":"a dark treasure cave full of gold coins","D":"a small old blacksmith workshop with fire","E":"a calm caribbean sea at sunrise with a sailing ship"},
"escenas":[E("Piratas del Caribe","B","a goofy pirate captain with a big blue hat and a wild orange beard, dramatic pose with a wooden sword","in_fast","aparece"),
E("Un pirata excéntrico","A","a goofy pirate captain with a big blue hat standing proudly on top of the mast of a tiny sinking boat","in","derecha"),
E("Esa noche","A","a young woman in an old fashioned dress surprised, grumpy pirates grabbing her arms","in","temblor"),
E("Ella tiene","C","a young woman holding up a shiny gold medallion, glowing golden light","in","luz"),
E("Un herrero","D","a brave young blacksmith with a hammer shaking hands with a goofy pirate captain in a blue hat","in","derecha"),
C("Y descubren","pirates turning into funny cartoon skeletons in the moonlight on a ship deck, a goofy pirate captain in a blue hat screaming in shock","in_fast","temblor"),
E("Sí, no pueden","B","a cartoon skeleton pirate laughing and shrugging, no blood","in","nervio"),
E("La maldición","C","a stone chest full of gold coins glowing in a cave, golden light","in","luz"),
E("En la batalla final","C","a goofy pirate captain in a blue hat dueling with wooden swords against a grumpy old pirate captain, sparks","in_fast","temblor"),
E("Rompen la maldición","E","a young blacksmith and a young woman hugging on a ship, a goofy pirate captain winking","out","luz")]})
