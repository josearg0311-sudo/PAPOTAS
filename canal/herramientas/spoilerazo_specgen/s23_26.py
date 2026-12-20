import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}


save({"id":"P23","slug":"el_diario_de_una_pasion","titulo":"El diario de una pasión en 45 segundos 📖💕","cierre":"¿LLORASTE? | COMENTA","publicar":"2026-12-29 20:00",
"narracion":"[excited] El diario de una pasión en cuarenta y cinco segundos. Spoiler: vas a llorar.\n[excited] ¡Esto es Spoilerazo!\n[curious] En un asilo, un viejito le lee una historia de amor a una señora que no recuerda nada.\n[happy] La historia: un chavo pobre y una chava rica se enamoran en un verano.\n[playful] Él hasta se cuelga de una rueda de la fortuna para conseguir una cita con ella.\n[sad] Pero los papás de ella los separan, y él le escribe una carta diario durante un año...\n[sad] ...y ella nunca las recibe.\n[tense] Años después, ella está comprometida con otro... y lo ve en el periódico.\n[happy] Va a buscarlo, y él le construyó la casa que siempre soñaron. Se besan bajo la lluvia.\n[shouting] ¡Y el viejito del asilo es él, y la señora es ella!\n[sad] Por un ratito ella lo recuerda... y esa noche se duermen juntos para siempre.\n[curious] ¿Aguantaste sin llorar? Te leo.",
"fondos":{"A":"a cozy nursing home room with flowers and a window","B":"a summer carnival at night with a big ferris wheel and lights","C":"a lake at sunset with white swans and a small rowboat","D":"a big white country house by a lake under heavy rain","E":"a small town mailbox on a country road in autumn"},
"escenas":[E("El diario","D","a young couple kissing passionately under heavy rain, soaking wet, little hearts","in_fast","aparece"),
E("En un asilo","A","a sweet old man reading a notebook to a confused old lady in a chair","in","luz"),
E("La historia","C","a poor young man in a simple shirt and a rich young woman in a summer dress laughing in a rowboat","in","luz"),
E("Él hasta se cuelga","B","a goofy young man hanging by one arm from a ferris wheel, a young woman laughing in shock","in_fast","nervio"),
E("Pero los papás","A","a young woman crying while strict rich parents pull her away, dramatic faces","in","temblor"),
E("...y ella nunca","E","a sad young man putting a letter into a mailbox, a huge pile of letters around him","in","luz"),
E("Años después","C","a young woman with an engagement ring looking at a newspaper in shock","in","nervio"),
C("Va a buscarlo","a young couple kissing under heavy rain in front of a big white country house by a lake, soaking wet, romantic","in","luz"),
E("Y el viejito","A","a sweet old man and an old lady holding hands and smiling, surprised happy tears","in_fast","luz"),
E("Por un ratito","A","an old couple asleep holding hands in a bed, peaceful smiles, soft golden light","out","luz")]})

save({"id":"P24","slug":"el_show_de_truman","titulo":"El show de Truman en 45 segundos 📺🌊","cierre":"¿Y SI TU VIDA FUERA UN SHOW? | COMENTA","publicar":"2026-12-30 14:00",
"narracion":"[excited] El show de Truman en cuarenta y cinco segundos. Spoiler: toda su vida es un programa de tele.\n[excited] ¡Esto es Spoilerazo!\n[happy] Un señor súper amable vive en un pueblito perfecto donde todo el mundo lo saluda.\n[curious] Lo que no sabe es que su pueblo es un estudio gigante... y que millones lo ven por televisión desde que nació.\n[playful] Su esposa, su mejor amigo... todos son actores. Y su esposa anuncia productos en medio de las pláticas.\n[tense] Un día le cae del cielo un reflector. Y empieza a sospechar.\n[shouting] ¡Nota que la gente da vueltas en círculos y que la radio narra lo que él hace!\n[excited] Así que intenta escapar... ¡en un barquito, aunque le tiene pánico al agua!\n[tense] El director le manda una tormenta para detenerlo, pero no se rinde.\n[shouting] ¡Y su barco choca contra la pared del cielo!\n[happy] Encuentra una puerta, se despide del público... y sale al mundo real.\n[curious] ¿Tú te darías cuenta? Te leo.",
"fondos":{"A":"a perfect pastel colored small seaside town with white fences and sunny sky","B":"a giant tv control room with many screens and buttons, no text","C":"a stormy sea at night with huge waves","D":"a calm sea meeting a painted blue sky wall with clouds and a small staircase going up to a door"},
"escenas":[E("El show de Truman","A","a cheerful man in a sweater waving happily, many tiny tv cameras hidden around him","in_fast","aparece"),
E("Un señor súper amable","A","a cheerful man in a sweater waving good morning to smiling neighbors","in","luz"),
E("Lo que no sabe","B","a crowd of people watching a big tv with excited faces, eating popcorn","in","luz"),
E("Su esposa","A","a fake smiling wife holding up a cereal box like a commercial, her husband confused","in","nervio"),
E("Un día le cae","A","a man in a sweater looking in shock at a big studio spotlight crashed on the street","in_fast","temblor"),
E("Nota que","A","a suspicious man squinting while the same neighbors walk in circles behind him","in","nervio"),
E("Así que intenta","C","a scared man in a sweater rowing a tiny sailboat, holding on tight","in","derecha"),
E("El director","B","a mysterious man in a beret pressing big buttons in a control room, angry face","in","temblor"),
C("Y su barco","a tiny sailboat crashing into a painted sky wall in the middle of the sea, a shocked man touching the wall","in_fast","temblor"),
E("Encuentra una puerta","D","a man in a sweater bowing happily in front of an open door in the sky, bright light","out","luz")]})

save({"id":"P25","slug":"ghost","titulo":"Ghost: la sombra del amor en 45 segundos 👻🏺","cierre":"¿CREES EN FANTASMAS? | COMENTA","publicar":"2026-12-30 20:00",
"narracion":"[excited] Ghost en cuarenta y cinco segundos. Spoiler: él es el fantasma.\n[excited] ¡Esto es Spoilerazo!\n[happy] Una pareja súper enamorada se muda a un depa nuevo. Ella hace cerámica, él trabaja en un banco.\n[sad] Pero una noche los asaltan en la calle... y él se queda como fantasma.\n[curious] Descubre que el asalto lo planeó su mejor amigo, que roba dinero del banco.\n[tense] Y que ella está en peligro. Pero nadie lo puede ver ni oír.\n[playful] Hasta que encuentra a una médium falsa... que de repente sí lo escucha. Y ella entra en pánico.\n[excited] Juntos engañan al amigo y le quitan el dinero: ¡y lo donan a unas monjas!\n[shouting] Él aprende a mover cosas y asusta al malo hasta que huye.\n[happy] Al final, ella por fin lo puede ver, se despiden...\n[sad] ...y él se va hacia la luz.\n[curious] ¿Qué harías si fueras fantasma? Te leo.",
"fondos":{"A":"a cozy artsy loft apartment with a pottery wheel","B":"a dark city alley at night with fog","C":"a small mystic fortune teller shop with candles and crystal ball","D":"a bank lobby with marble floors","E":"a bright heavenly white light in a dark apartment"},
"escenas":[E("Ghost en","A","a glowing see-through ghost man smiling sadly and floating, soft blue glow","in_fast","aparece"),
E("Una pareja","A","a happy young woman shaping clay on a pottery wheel while her boyfriend hugs her from behind, messy hands","in","luz"),
E("Pero una noche","B","a glowing see-through ghost man looking at his own transparent hands in shock","in","niebla"),
E("Descubre","D","a sneaky man in a suit with a fake smile counting money behind a ghost's back","in","nervio"),
E("Y que ella","A","a glowing ghost man yelling to a woman who can't see him, frustrated","in","temblor"),
E("Hasta que encuentra","C","a funny fortune teller lady in a turban screaming in panic, a ghost man waving next to her","in_fast","nervio"),
E("Juntos engañan","D","a funny fortune teller lady giving a giant check to two surprised nuns, comedic","in","luz"),
C("Él aprende","a glowing ghost man making books and furniture fly around a scared man in a suit in a dark apartment, funny scary","in_fast","temblor"),
E("Al final","A","a young woman and a glowing ghost man touching hands, teary eyes, warm glow","in","luz"),
E("...y él se va","E","a glowing ghost man walking into a bright heavenly light, waving goodbye","out","luz")]})

save({"id":"P26","slug":"click","titulo":"Click en 45 segundos 📺⏩","cierre":"¿QUÉ PARTE ADELANTARÍAS? | COMENTA","publicar":"2026-12-31 14:00",
"narracion":"[excited] Click en cuarenta y cinco segundos. Spoiler: no adelantes tu vida.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un arquitecto trabaja tanto que nunca tiene tiempo para su familia.\n[curious] Un día compra un control remoto universal... que controla su vida.\n[playful] Pone en pausa a su jefe, le baja el volumen al perro y adelanta el tráfico.\n[excited] ¡Y adelanta las partes aburridas, como las peleas y las enfermedades!\n[tense] Pero el control aprende... y empieza a adelantar solo.\n[shouting] ¡Se salta años enteros! De repente está viejo, gordo y divorciado.\n[sad] Su papá murió y ni se dio cuenta.\n[sad] En la boda de su hijo, se desmaya en la lluvia diciéndole: la familia va primero.\n[happy] Y despierta: todo fue un sueño. Abraza a su familia y les promete estar siempre ahí.\n[curious] ¿Qué parte de tu vida adelantarías? Te leo.",
"fondos":{"A":"a busy architect office with blueprints and models","B":"a cozy suburban family living room with a big sofa","C":"a big electronics store with a mysterious back room glowing","D":"a rainy street outside a wedding church at night","E":"a sunny family backyard with a trampoline"},
"escenas":[E("Click en","B","a goofy dad on a sofa pointing a glowing universal remote control, mischievous grin","in_fast","aparece"),
E("Un arquitecto","A","a stressed dad in a shirt and tie buried under blueprints, sad kids waving in the background","in","nervio"),
E("Un día compra","C","a weird scientist with crazy hair handing a glowing remote control to a goofy dad","in","luz"),
E("Pone en pausa","A","a goofy dad laughing next to his boss frozen mid yell, a remote in his hand","in","nervio"),
E("Y adelanta","B","a goofy dad pressing fast forward on a remote while his family moves super fast around him in blurry lines","in_fast","polvo"),
C("Pero el control","a confused dad being pulled through a swirling tunnel of clocks and calendar pages, holding a glowing remote","in_fast","temblor"),
E("Se salta años","B","a chubby old man with gray hair in a robe looking at his belly in shock, remote in hand","in","temblor"),
E("Su papá murió","B","a sad old man looking at a family photo frame, teary eyes","in","luz"),
E("En la boda","D","an old man lying on a wet street hugging his young adult son in a suit under the rain, emotional","in","luz"),
E("Y despierta","E","a happy young dad hugging his wife and kids in a sunny backyard, laughing","out","luz")]})
