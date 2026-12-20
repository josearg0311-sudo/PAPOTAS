import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}

save({"id":"P15","slug":"un_viernes_de_locos","titulo":"Un viernes de locos en 45 segundos 🔄🎸","cierre":"¿CON QUIÉN CAMBIARÍAS? | COMENTA","publicar":"2026-12-25 20:00",
"narracion":"[excited] Un viernes de locos en cuarenta y cinco segundos. Spoiler: mamá e hija cambian de cuerpo.\n[excited] ¡Esto es Spoilerazo!\n[playful] Una mamá psicóloga súper estricta y su hija rockera no se soportan.\n[curious] En un restaurante chino, una señora les da unas galletas de la fortuna... mágicas.\n[shouting] ¡Y a la mañana siguiente despiertan una en el cuerpo de la otra!\n[playful] La mamá tiene que ir a la prepa, y la hija atender pacientes.\n[sarcastic] La mamá saca diez y la hija le cambia el look.\n[happy] Poco a poco cada una entiende lo difícil que es la vida de la otra.\n[tense] Pero el día de la boda coincide con el concierto de la hija.\n[excited] La mamá, en el cuerpo de la hija, toca la guitarra... ¡y lo hace increíble!\n[happy] Se piden perdón... y regresan a sus cuerpos.\n[curious] ¿Con quién cambiarías de cuerpo un día? Te leo.",
"fondos":{"A":"a tidy suburban family kitchen in the morning","B":"a red and gold chinese restaurant with lanterns","C":"a messy teenage bedroom with rock posters without text and a guitar","D":"a busy high school classroom with desks","E":"a fancy wedding reception hall with flowers","F":"a small rock concert stage with colorful lights"},
"escenas":[E("Un viernes de locos","A","a strict mom in a blazer and a rocker teen daughter with a guitar, both screaming at each other, swirly magic around them","in_fast","aparece"),
E("Una mamá psicóloga","A","a strict mom in a blazer and a rocker teen daughter with dark eyeliner pointing at each other angrily","in","nervio"),
E("En un restaurante chino","B","a mysterious elderly lady holding two glowing golden fortune cookies, mischievous smile","in","luz"),
C("Y a la mañana siguiente","a strict mom and her rocker teen daughter waking up screaming in shock looking at their own hands in a bedroom, magic sparkles everywhere","in_fast","temblor"),
E("La mamá tiene que ir","D","a rocker teen girl acting like a serious adult, wearing reading glasses and correcting the teacher, classmates confused","in","derecha"),
E("La mamá saca","A","a mom in a blazer with a wild new punk hairstyle and ripped jeans, posing proudly like a teenager","in_fast",""),
E("Poco a poco","A","a mom and her teen daughter sitting on the floor talking softly, warm smiles","in","luz"),
E("La mamá, en el cuerpo","F","a rocker teen girl playing an electric guitar like a rock star, golden spotlight, jumping","in_fast","temblor luz"),
E("Se piden perdón","E","a mom in a wedding dress hugging her teen daughter with a guitar on her back, happy tears","out","luz")]})

save({"id":"P16","slug":"volver_al_futuro","titulo":"Volver al futuro en 45 segundos ⚡🚗","cierre":"¿A QUÉ AÑO IRÍAS? | COMENTA","publicar":"2026-12-26 14:00",
"narracion":"[excited] Volver al futuro en cuarenta y cinco segundos. Spoiler: casi borra su propia existencia.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un adolescente es mejor amigo de un científico loco que convirtió un auto en máquina del tiempo.\n[shouting] Pero algo sale mal... ¡y el chico viaja treinta años al pasado!\n[playful] Ahí conoce a sus papás de jóvenes... y su mamá se enamora de él. Incómodo.\n[tense] Si sus papás no se enamoran, él desaparece de las fotos.\n[excited] Así que arma un plan para juntarlos en el baile de la escuela.\n[happy] Su papá por fin se arma de valor, le da un golpe al abusón... ¡y se besan!\n[tense] Para volver, necesita un rayo que caerá en el reloj del pueblo.\n[shouting] ¡El científico conecta el cable justo a tiempo y el auto desaparece en llamas!\n[happy] Regresa a casa, y su familia ahora es exitosa y feliz.\n[curious] ¿A qué año viajarías tú? Te leo.",
"fondos":{"A":"a messy garage laboratory full of clocks and gadgets","B":"a night parking lot of a shopping mall with fire trails on the ground","C":"a 1950s small town square with a big clock tower and old cars","D":"a 1950s diner with a counter and stools","E":"a 1950s school dance hall with balloons and a stage","F":"a modern cozy suburban house living room in the morning"},
"escenas":[E("Volver al futuro","C","a futuristic silver sports car with open gull wing doors, glowing with golden lightning, no logos","in_fast","aparece luz"),
E("Un adolescente","A","a crazy old scientist with wild white hair and a teenage boy with a puffy vest, both amazed","in","polvo"),
C("Pero algo sale mal","a silver futuristic sports car disappearing in a flash of golden lightning in a night parking lot, leaving two lines of fire, a crazy scientist screaming with joy","in_fast","temblor luz"),
E("Ahí conoce","D","a nerdy shy teenage boy from the 1950s with glasses and a teenage girl from the 1950s with heart eyes, staring at a boy in a puffy vest","in","derecha"),
E("Si sus papás","C","a teenage boy in a puffy vest looking in horror at his own transparent fading hand, holding a photo","in","niebla"),
E("Así que arma","E","a teenage boy in a puffy vest with a sly grin whispering to a nerdy shy boy with glasses","in",""),
E("Su papá por fin","E","a nerdy boy with glasses proudly punching the air, a big bully falling backwards with stars around his head","in_fast","temblor"),
E("Para volver","C","a crazy old scientist with wild white hair hanging from the clock tower holding a cable, storm and lightning","in","temblor nervio"),
E("Regresa a casa","F","a happy teenage boy in a puffy vest hugging his cool smiling parents","out","luz")]})

save({"id":"P17","slug":"bruce_todopoderoso","titulo":"Bruce Todopoderoso en 45 segundos ⚡🙏","cierre":"¿QUÉ HARÍAS CON PODERES? | COMENTA","publicar":"2026-12-26 20:00",
"narracion":"[excited] Bruce Todopoderoso en cuarenta y cinco segundos. Spoiler: ser Dios no es tan fácil.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un reportero tiene el peor día de su vida: lo humillan y lo corren.\n[shouting] Así que le grita al cielo que Dios no hace bien su trabajo.\n[curious] Y Dios le contesta... con una oferta: ser Dios por un rato.\n[excited] ¡Ahora tiene todos los poderes!\n[playful] Parte su sopa como el mar, jala la luna para una cita romántica y humilla a su rival.\n[tense] Pero empieza a escuchar millones de oraciones, y a todos les dice que sí.\n[shouting] ¡Todos ganan la lotería, la ciudad se vuelve un caos y su novia lo deja!\n[sad] Arrepentido, le pide a Dios que lo libere... y lo atropella un camión.\n[happy] Pero sobrevive, se reconcilia con su novia y por fin aprende a ser humilde.\n[curious] ¿Qué harías tú con los poderes de Dios? Te leo.",
"fondos":{"A":"a busy tv news studio with cameras and lights, no text","B":"a dark rainy city street at night","C":"a heavenly bright white room with soft clouds and golden light","D":"a cozy apartment kitchen with a table","E":"a rooftop at night with a giant full moon very close","F":"a chaotic city street full of people celebrating with flying paper money"},
"escenas":[E("Bruce Todopoderoso","C","a goofy man in a suit with glowing golden hands and a cocky smile, floating in the air","in_fast","aparece luz"),
E("Un reportero","A","a goofy tv reporter in a suit soaked and humiliated, a pie on his face, sad face","in","nervio"),
E("Así que le grita","B","a furious man in a wet suit yelling up at the sky with fists raised, rain falling","in_fast","temblor"),
E("Y Dios le contesta","C","a calm elderly man with a white beard in a white suit holding a mop, kind smile","in","luz"),
E("Parte su sopa","D","a goofy man in a suit parting a bowl of red soup in two with his hands, amazed grin","in","luz"),
E("Pero empieza","D","a stressed man in a suit surrounded by thousands of flying sticky notes, screaming","in_fast","nervio"),
C("Todos ganan","a chaotic city street full of cartoon people celebrating with flying paper money and fireworks while a man in a suit holds his head in panic","in_fast","temblor"),
E("Arrepentido","B","a man in a suit kneeling on a wet street with open arms looking up humbly, rain falling, headlights behind him","in","niebla"),
E("Pero sobrevive","E","a happy man hugging his girlfriend in front of a giant golden moon, romantic","out","luz")]})

save({"id":"P18","slug":"forrest_gump","titulo":"Forrest Gump en 45 segundos 🏃🍫","cierre":"¿TU ESCENA FAVORITA? | COMENTA","publicar":"2026-12-27 14:00",
"narracion":"[excited] Forrest Gump en cuarenta y cinco segundos. Spoiler: corre... y corre... y corre.\n[excited] ¡Esto es Spoilerazo!\n[curious] Un hombre sencillo, sentado en una banca, cuenta su vida.\n[sad] De niño usaba aparatos en las piernas. Pero un día los rompe corriendo... ¡y ya nadie lo alcanza!\n[excited] Por correr, se vuelve estrella de fútbol americano, héroe de guerra y campeón de ping pong.\n[playful] Pone un negocio de camarones... y se hace millonario de casualidad.\n[sad] Pero todo ese tiempo solo piensa en una persona: su amor de la infancia, Jenny.\n[excited] Un día empieza a correr por todo el país durante tres años.\n[happy] Al final, Jenny lo busca, le presenta a su hijo... y se casan.\n[sad] Ella muere poco después, y él cría al niño solo.\n[happy] Como decía su mamá: la vida es como una caja de chocolates.\n[curious] ¿Cuál es tu escena favorita? Te leo.",
"fondos":{"A":"a sunny park bus stop with a wooden bench and a white feather in the air","B":"a dusty country road in the south with tall grass and a big tree","C":"a huge american football stadium full of cheering crowd","D":"a shrimp boat on the sea at sunset","E":"a long empty desert highway with mountains","F":"a peaceful countryside house with a big tree and a swing"},
"escenas":[E("Forrest Gump","E","a kind bearded man in a red cap and shorts running happily, a crowd of joggers behind him","in_fast","aparece"),
E("Un hombre sencillo","A","a kind simple man in a cream suit sitting on a bench holding a golden box of chocolates, gentle smile","in","luz"),
E("De niño usaba","B","a small boy with leg braces breaking free and running super fast, metal pieces flying, determined face","in_fast","polvo"),
E("Por correr","C","a kind man in a football uniform running with the ball, crowd cheering, golden confetti","in_fast","temblor"),
E("Pone un negocio","D","a kind man and his friend with a big mustache sitting in a wheelchair on a shrimp boat, celebrating with a pile of shrimp","in","derecha"),
E("Pero todo ese tiempo","B","a kind man sitting under a big tree holding a small flower, daydreaming about a girl, little hearts","in","luz"),
E("Un día empieza","E","a kind bearded man in a red cap running on a desert highway, sweaty and happy","in","derecha"),
E("Al final","F","a kind man in a suit holding hands with a woman and a little boy, sunset glow","in","luz"),
E("Como decía","A","a kind simple man on a bench offering a golden chocolate from a box, warm smile, a white feather floating","out","luz")]})
