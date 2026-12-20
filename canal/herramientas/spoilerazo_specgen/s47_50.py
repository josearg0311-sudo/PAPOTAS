import json,re,sys
OUT='/home/user/PAPOTAS/peliculas/guiones/specs/'
def save(d):
    n=d['narracion']; w=len(re.sub(r'\[.*?\]','',n).split())
    for e in d['escenas']: assert e['desde'] in n,(d['id'],e['desde'])
    assert len(d['fondos'])<=7 and sum('pj' in e for e in d['escenas'])<=9
    json.dump(d,open(OUT+d['id']+'.json','w'),ensure_ascii=False,indent=0); print(d['id'],w,'palabras')
def E(desde,fondo,pj,mov='in',ef=''): return {"desde":desde,"fondo":fondo,"pj":pj,"mov":mov,"efecto":ef}
def C(desde,comp,mov='in_fast',ef=''): return {"desde":desde,"completa":comp,"mov":mov,"efecto":ef}



save({"id":"P47","slug":"en_busca_de_la_felicidad","titulo":"En busca de la felicidad en 45 segundos 💼❤️","cierre":"¿TE HIZO LLORAR? | COMENTA","publicar":"2027-01-10 20:00",
"narracion":"[excited] En busca de la felicidad en cuarenta y cinco segundos. Spoiler: lo contratan.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un papá vende unos aparatos médicos carísimos que nadie quiere comprar.\n[sad] Su esposa se cansa de la pobreza y lo deja solo con su hijo de cinco años.\n[curious] Un día consigue unas prácticas en una empresa de bolsa... pero sin sueldo, y solo uno de veinte será contratado.\n[tense] Los corren de su departamento, y acaban durmiendo en albergues.\n[sad] Una noche duermen encerrados en el baño de una estación del metro, y él llora en silencio.\n[playful] De día, corre de un lado a otro con traje, vendiendo y estudiando más que nadie.\n[surprised] El último día, los jefes lo llaman a la oficina... ¡y le dicen que está contratado!\n[happy] Sale a la calle llorando de felicidad y abraza a su hijo.\n[curious] ¿Sabías que es una historia real? Te leo.",
"fondos":{"A":"a busy san francisco street in the 1980s","B":"a small messy apartment kitchen at night","C":"a busy stock broker office with old computers and phones","D":"a homeless shelter with rows of bunk beds at night","E":"a subway station restroom at night, tiled walls"},
"escenas":[E("En busca","C","a happy dad in a suit with tears of joy, fist up, original design","in_fast","aparece"),
E("Un papá","A","a tired dad in a suit carrying a heavy grey medical scanner machine, sweaty","in","nervio"),
E("Su esposa","B","an angry mom with a suitcase leaving, a sad dad and a little boy watching","in","luz"),
E("Un día","C","a hopeful dad in a suit and tie surrounded by many young men in suits, nervous","in","nervio"),
E("Los corren","D","a sad dad and his little boy carrying bags looking for a bunk bed","in","luz"),
E("Una noche","E","a dad hugging his sleeping little boy on the floor, tears in his eyes","in","luz"),
E("De día","A","a dad in a suit running fast with papers and a phone, determined","in_fast","temblor"),
E("El último","C","three bosses in suits smiling at a surprised dad, shaking hands","in","luz"),
C("Sale a la calle","a dad in a suit crying of happiness hugging his little boy on a crowded san francisco street","out","luz")]})

save({"id":"P48","slug":"armageddon","titulo":"Armagedón en 45 segundos ☄️🚀","cierre":"¿TE QUEDARÍAS TÚ? | COMENTA","publicar":"2027-01-11 14:00",
"narracion":"[excited] Armagedón en cuarenta y cinco segundos. Spoiler: el papá se sacrifica.\n[excited] ¡Esto es Spoilerazo!\n[tense] Un asteroide del tamaño de Texas viene directo a la Tierra.\n[curious] El plan: mandar a unos perforadores petroleros al espacio a meterle una bomba nuclear.\n[playful] El jefe acepta, pero con su equipo de locos... incluido el novio de su hija, que él odia.\n[shouting] Despegan en dos naves, y una se estrella en el asteroide.\n[tense] Perforan entre rocas que vuelan... pero el control remoto de la bomba se rompe.\n[sad] Alguien se tiene que quedar a detonarla a mano. Le toca al novio.\n[sad] Pero el papá lo engaña, lo regresa a la nave... y se queda él.\n[sad] Se despide de su hija por video, y aprieta el botón.\n[happy] El asteroide se parte en dos, la Tierra se salva, y la hija se casa con el novio.\n[curious] ¿Tú te habrías quedado? Te leo.",
"fondos":{"A":"planet earth seen from space with a giant flaming asteroid approaching","B":"an oil rig in the middle of the ocean","C":"a rocky grey asteroid surface with sharp rocks and dust, stars","D":"a mission control room with screens"},
"escenas":[E("Armagedón","C","a brave tough oil driller in a white space suit with a helmet under his arm, serious face","in_fast","aparece"),
E("Un asteroide","D","nervous scientists in a control room screaming and pointing up","in","temblor"),
E("El plan","B","a tough bald oil driller boss in a hard hat with crossed arms, surprised face","in","luz"),
E("El jefe acepta","B","a gang of goofy oil drillers in overalls and a young blond guy winking, a grumpy boss","in","nervio"),
C("Despegan","two white space shuttles flying in space toward a giant flaming asteroid, explosions","in_fast","temblor"),
E("Perforan","C","astronauts in white space suits drilling a hole with a big drill while rocks fly","in_fast","temblor"),
E("Alguien","C","a worried young blond astronaut in a white space suit holding a red button","in","nervio"),
E("Pero el papá","C","a brave older astronaut pushing a young astronaut away, determined face","in","luz"),
E("Se despide","D","a crying young woman with a headset in front of a screen, hand on the glass","in","luz"),
E("El asteroide","A","a happy bride and groom hugging under falling confetti","out","luz")]})

save({"id":"P49","slug":"patch_adams","titulo":"Patch Adams en 45 segundos 🤡🩺","cierre":"¿LA RISA CURA? | COMENTA","publicar":"2027-01-11 20:00",
"narracion":"[excited] Patch Adams en cuarenta y cinco segundos. Spoiler: se gradúa de doctor, con nariz de payaso.\n[excited] ¡Esto es Spoilerazo!\n[sad] Un hombre muy deprimido se interna él solito en un hospital psiquiátrico.\n[happy] Ahí descubre que hacer reír a los demás lo cura a él también.\n[curious] Así que decide estudiar medicina... a los cuarenta años.\n[playful] Pero en vez de estudiar, se mete al hospital a hacer reír a los niños con cáncer, con narices de payaso.\n[angry] El director lo odia y lo quiere correr.\n[sad] Abre una clínica gratis con sus amigos, pero un paciente mata a su mejor amiga. Casi se rinde.\n[tense] Lo llevan a juicio para expulsarlo de la escuela.\n[shouting] Él defiende que un doctor debe tratar personas, no enfermedades... ¡y gana!\n[happy] En su graduación, se da la vuelta... y enseña el trasero a todos.\n[curious] ¿Tú crees que la risa cura? Te leo.",
"fondos":{"A":"a hospital children ward with colorful beds and balloons","B":"a medical school lecture hall","C":"an old wooden country house turned into a free clinic","D":"a serious courtroom with wooden benches","E":"an outdoor graduation ceremony with chairs and a stage"},
"escenas":[E("Patch Adams","E","a funny tall man in a graduation gown wearing a red clown nose, big smile","in_fast","aparece"),
C("Un hombre","a very sad man in a bathrobe sitting alone in a gloomy old mental hospital room with a window","in","luz"),
E("Ahí descubre","A","a funny man in a bathrobe making a patient laugh with a silly face","in","luz"),
E("Así que","B","a funny forty year old man in a white coat sitting among young students, smiling","in","luz"),
E("Pero en vez","A","a funny doctor with a red clown nose and a bedpan on his head making bald kids laugh","in_fast","nervio"),
E("El director","B","a strict bald dean in a suit pointing angrily, red face","in","temblor"),
E("Abre una","C","a heartbroken young doctor sitting on wooden steps crying, head in hands","in","luz"),
E("Lo llevan","D","a doctor in a suit standing in front of judges, nervous face","in","nervio"),
E("Él defiende","D","a doctor speaking passionately with his arm raised, kids in clown noses cheering","in_fast","temblor"),
E("En su graduación","E","a funny man in a graduation gown turning around showing his underwear, shocked people laughing","out","luz")]})

save({"id":"P50","slug":"rapido_y_furioso","titulo":"Rápido y furioso en 45 segundos 🏎️💨","cierre":"¿EL MEJOR CARRO DEL CINE? | COMENTA","publicar":"2027-01-12 14:00",
"narracion":"[excited] Rápido y furioso en cuarenta y cinco segundos. Spoiler: el policía deja escapar al ladrón.\n[excited] ¡Esto es Spoilerazo!\n[curious] Alguien está robando camiones en plena carretera desde carros tuneados.\n[tense] Así que la policía mete a un agente encubierto al mundo de las carreras callejeras de Los Ángeles.\n[playful] Ahí conoce al rey de las carreras, un musculoso que solo cree en la familia... y se enamora de su hermana.\n[surprised] Pero descubre que el rey de las carreras es justo el ladrón de los camiones.\n[shouting] En el último robo todo sale mal. ¡El policía tiene que revelar quién es!\n[tense] Al final, el ladrón y el policía hacen una carrera de un cuarto de milla... y un tren casi los aplasta.\n[sad] El ladrón choca, herido, y llegan las patrullas.\n[happy] Pero el policía le da las llaves de su carro... y lo deja escapar.\n[curious] ¿Tú lo habrías dejado ir? Te leo.",
"fondos":{"A":"a desert highway at night","B":"a street race at night with neon lights and crowd, no logos","C":"a garage workshop with tools and a barbecue","D":"a railroad crossing on a sunny road"},
"escenas":[E("Rápido y furioso","B","a muscular bald street racer leaning on a red muscle car, cool face","in_fast","aparece"),
C("Alguien está","three black tuned sports cars surrounding a big truck on a desert highway at night, sparks, no logos","in_fast","temblor"),
E("Así que","B","a young blond undercover cop with a blue shirt next to an orange tuned car, smiling","in","luz"),
E("Ahí conoce","C","a muscular bald man with a cross necklace and a pretty girl at a barbecue, a blond guy in love","in","luz"),
E("Pero descubre","A","a shocked young blond cop looking at a muscular bald man in a black mask","in","nervio"),
E("En el último","A","a young blond cop showing a police badge, shouting, a truck behind","in_fast","temblor"),
E("Al final","D","two cars racing side by side, a train passing behind them, drivers screaming","in_fast","temblor"),
E("El ladrón","D","a hurt muscular bald man sitting next to a crashed red car, sad face","in","nervio"),
E("Pero el policía","D","a young blond cop handing car keys to a muscular bald man, both smiling","out","luz")]})
