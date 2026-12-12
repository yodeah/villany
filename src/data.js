const pair = (english, hungarian) => ({en: english, hu: hungarian});
const section = (title, body) => ({title, body});
const question = (prompt, options, answer, why) => ({prompt, options, answer, why});
const lessons = [
{
  title: pair("Safety first", "Első a biztonság"), icon: "!",
  summary: pair("Recognize electrical hazards and choose a safe response.", "Ismerd fel a villamos veszélyeket, és válassz biztonságos teendőt."),
  concepts: [
    section(pair("Shock, heat and fire", "Áramütés, hő és tűz"), pair("Current through the body can cause serious injury. Damaged insulation can expose energized parts. Loose or damaged connections can overheat even when the appliance seems to work. Water and damp skin increase shock risk.", "A testen átfolyó áram súlyos sérülést okozhat. A sérült szigetelés miatt feszültség alatt álló részek válhatnak hozzáférhetővé. A laza vagy sérült kötések akkor is túlmelegedhetnek, ha a készülék működik. A víz és a nedves bőr növeli az áramütés veszélyét.")),
    section(pair("Separate observation from repair", "A megfigyelés és a javítás határa"), pair("Use equipment as intended and look for damage from the outside. Leave fixed wiring, exposed conductors and live measurements to a qualified electrician. A switch in the off position alone cannot establish that wiring is safe to touch.", "A berendezést rendeltetésszerűen használd, és csak kívülről keress látható sérülést. A rögzített vezetékhálózatot, a szabadon lévő vezetőket és a feszültség alatti mérést bízd villanyszerelőre. A kapcsoló kikapcsolt állása önmagában nem igazolja, hogy a vezeték biztonságosan érinthető."))
  ],
  example: pair("An outlet crackles and smells burnt. Stop using it and arrange an electrician’s inspection. If there is smoke or fire, leave the area and call emergency services from a safe place.", "Egy aljzat serceg, és égett szaga van. Ne használd tovább, és vizsgáltasd meg villanyszerelővel. Füst vagy tűz esetén hagyd el a veszélyes területet, és biztonságos helyről hívd a segélyhívót."),
  questions: [
    question(pair("What is the appropriate response to a crackling outlet?", "Mi a teendő, ha serceg az aljzat?"), pair(["Try a different appliance in it","Stop using it and arrange an inspection","Open it to check the wires"],["Próbálj ki benne egy másik készüléket","Ne használd, és vizsgáltasd meg","Nyisd ki, és nézd meg a vezetékeket"]),1,pair("Crackling can indicate arcing or a damaged connection.", "A sercegés ívképződésre vagy sérült kötésre utalhat.")),
    question(pair("What does turning off a light switch establish?", "Mit igazol a lámpakapcsoló lekapcsolása?"), pair(["That every wire in the fitting is safe","That the whole circuit is isolated","Only that the switch is in its off position"],["Minden vezeték biztonságosan érinthető a lámpában","A teljes áramkör le van választva","Csak azt, hogy a kapcsoló kikapcsolt állásban van"]),2,pair("A wall switch alone cannot verify isolation.", "A fali kapcsoló önmagában nem igazolja a leválasztást.")),
    question(pair("There is smoke coming from electrical equipment. What comes first?", "Füst jön egy elektromos berendezésből. Mi az első teendő?"), pair(["Leave the danger area and call emergency services from safety","Throw water onto the equipment","Open the equipment to look for the source"],["Hagyd el a veszélyes területet, és biztonságos helyről hívd a segélyhívót","Önts vizet a berendezésre","Nyisd fel a berendezést, és keresd meg a forrást"]),0,pair("Prioritize getting people away and calling for help.", "Első az emberek biztonsága és a segítséghívás."))
  ]
},
{
  title: pair("Electricity fundamentals", "Az elektromosság alapjai"), icon:"V",
  summary: pair("Understand voltage, current, resistance, power and energy.", "Értsd meg a feszültséget, áramot, ellenállást, teljesítményt és energiát."),
  concepts: [
    section(pair("Voltage, current and resistance", "Feszültség, áram és ellenállás"), pair("Voltage is a difference in electric potential, measured in volts (V). Current is the rate of charge flow, measured in amperes (A). Resistance opposes current, measured in ohms (Ω). For an ideal resistor, current equals voltage divided by resistance: I = V ÷ R.", "A feszültség két pont villamos potenciáljának különbsége, mértékegysége a volt (V). Az áramerősség megmutatja, mennyi töltés halad át időegység alatt, mértékegysége az amper (A). Az ellenállás akadályozza az áramot, mértékegysége az ohm (Ω). Ideális ellenállásnál I = U ÷ R.")),
    section(pair("Power and energy", "Teljesítmény és energia"), pair("Power measures the rate at which energy is transferred, in watts (W). For the simple DC resistor in this course, P = V × I. Energy is power multiplied by time. A device drawing 1 kW continuously for 2 hours uses 2 kWh. Convert watts to kilowatts by dividing by 1,000 before multiplying by hours.", "A teljesítmény az energiaátadás üteme, mértékegysége a watt (W). A tanfolyam egyszerű egyenáramú ellenállásánál P = U × I. Az energia a teljesítmény és az idő szorzata. Egy 1 kW-os készülék 2 óra folyamatos működés alatt 2 kWh energiát használ. Az órákkal való szorzás előtt oszd el a wattban megadott teljesítményt 1000-rel, hogy kilowattot kapj."))
  ],
  example: pair("In the simulator, set 6 V across a 12 Ω resistor. The model gives 0.5 A and 3 W. Double the resistance at the same voltage and compare the readings.", "A szimulátorban állíts be 6 V feszültséget egy 12 Ω-os ellenálláson. Az eredmény 0,5 A és 3 W. Duplázd meg az ellenállást változatlan feszültség mellett, és hasonlítsd össze az értékeket."),
  lab: "ohm",
  questions:[
    question(pair("What is the current through an ideal 12 Ω resistor at 6 V?", "Mekkora az áram egy ideális 12 Ω-os ellenálláson 6 V feszültségnél?"),pair(["2 A","0.5 A","72 A"],["2 A","0,5 A","72 A"]),1,pair("Divide voltage by resistance: 6 ÷ 12 = 0.5 A.", "Oszd el a feszültséget az ellenállással: 6 ÷ 12 = 0,5 A.")),
    question(pair("Which unit measures energy used over time?", "Melyik mértékegység adja meg az idő alatt felhasznált energiát?"),pair(["Ampere","Watt","Kilowatt-hour"],["Amper","Watt","Kilowattóra"]),2,pair("A kilowatt-hour is power multiplied by time.", "A kilowattóra teljesítmény és idő szorzata.")),
    question(pair("What happens to current when resistance doubles at fixed voltage?", "Mi történik az áramerősséggel, ha az ellenállás megduplázódik, a feszültség pedig állandó?"),pair(["It halves","It doubles","It stays the same"],["A felére csökken","Megduplázódik","Változatlan marad"]),0,pair("An ideal resistor follows I = voltage ÷ resistance.", "Ideális ellenállásnál az áramerősség a feszültség és az ellenállás hányadosa."))
  ]
},
{
  title: pair("How circuits work", "Az áramkörök működése"), icon:"⎍",
  summary: pair("Follow a closed loop and compare series and parallel circuits.", "Kövesd a zárt áramutat, és hasonlítsd össze a soros és párhuzamos kapcsolást."),
  concepts: [
    section(pair("A path back to the source", "Zárt út az áramforráshoz"), pair("A simple circuit contains a source, a load and a conducting loop. An open switch breaks the path, so current stops in that loop. In this model, a battery drives direct current (DC) in one direction. Household mains voltage alternates (AC), so in a simple resistive load the current reverses periodically.", "Egy egyszerű áramkör áramforrásból, fogyasztóból és vezető hurokból áll. A nyitott kapcsoló megszakítja az áramutat. Ebben a modellben az elem egy irányban folyó egyenáramot (DC) hoz létre. A háztartási hálózat feszültsége váltakozik (AC), ezért egy egyszerű ohmos fogyasztó árama időszakosan irányt vált.")),
    section(pair("Series and parallel", "Soros és párhuzamos kapcsolás"), pair("Series components share one current path. A break stops current through the entire path. Parallel components sit on separate branches across the same source voltage. When one branch opens, the others can still operate.", "Soros kapcsolásban az alkatrészek ugyanazon az áramúton helyezkednek el. Egyetlen szakadás az egész áramúton megszünteti az áramot. Párhuzamos kapcsolásban az alkatrészek külön ágakban vannak, azonos tápfeszültségen. Ha egy ág megszakad, a többi működhet tovább."))
  ],
  example: pair("Two lights on independent branches can stay independent: switching one off leaves the other lit. Try the same switch in the series model and compare.", "Két külön ágon lévő lámpa egymástól függetlenül működhet: ha az egyiket lekapcsolod, a másik világít. Próbáld ki ugyanazt a kapcsolót a soros modellben is."),
  lab:"circuit",
  questions:[
    question(pair("What does a simple circuit need for sustained current?", "Mi kell egy egyszerű áramkörben a tartós áramfolyáshoz?"),pair(["An open switch","A closed path and a source","Two disconnected loads"],["Nyitott kapcsoló","Zárt áramút és áramforrás","Két leválasztott fogyasztó"]),1,pair("Charge flows around a complete path when the source provides a potential difference.", "A töltés zárt úton áramlik, ha a forrás feszültséget hoz létre.")),
    question(pair("Two lamps share one series path. One opens. What happens?", "Két lámpa közös soros áramúton van. Az egyik áramköre megszakad. Mi történik?"),pair(["Both go out","The other stays on","The source becomes AC"],["Mindkettő kialszik","A másik tovább világít","A forrás váltakozó áramúvá válik"]),0,pair("An interruption anywhere opens the only series path.", "A soros körben egyetlen áramút van, és a szakadás ezt megszakítja.")),
    question(pair("What stays the same across two ideal parallel branches?", "Mi azonos két ideális párhuzamos ágon?"),pair(["Their resistance","Their current regardless of load","Their voltage"],["Az ellenállásuk","Az áramuk a terheléstől függetlenül","A feszültségük"]),2,pair("Both branches connect across the same two points.", "Mindkét ág ugyanahhoz a két ponthoz csatlakozik."))
  ]
},
{
  title: pair("Household circuits", "Háztartási áramkörök"), icon:"⌂",
  summary: pair("Read a home’s electrical layout from the meter to the loads.", "Ismerd meg a lakás hálózatát a mérőtől a fogyasztókig."),
  concepts: [
    section(pair("Meter, distribution board and branches", "Mérő, elosztótábla és áramkörök"), pair("The meter records energy use. The distribution board divides the supply among circuits and houses protective devices. Lighting, outlets and larger appliances may be on separate circuits. Circuit labels can help describe a problem from outside a closed board.", "A fogyasztásmérő rögzíti a felhasznált energiát. Az elosztótábla elosztja a betáplálást az áramkörök között, és védelmi eszközöket tartalmaz. A világítás, az aljzatok és a nagyobb készülékek külön áramkörökön lehetnek. Az elosztó kívülről olvasható feliratai segíthetnek a hiba leírásában.")),
    section(pair("Line, neutral and protective earth", "Fázis, nulla és védővezető"), pair("Line and neutral form the normal supply path in a typical single-phase circuit. Protective earth connects exposed conductive parts where required and can carry fault current. Neither appearance nor wire color proves a conductor’s function or that it is safe to touch.", "Egy tipikus egyfázisú áramkörben a fázis- és a nullavezető alkotja az üzemi áramutat. A védővezető az előírt helyeken a hozzáférhető vezető részekhez csatlakozik, és hibaáramot vezethet. A vezeték kinézete vagy színe önmagában nem igazolja a szerepét vagy a biztonságos érinthetőséget."))
  ],
  example: pair("Kitchen outlets go dead while hallway lights work. That pattern can help an electrician narrow the search to an affected circuit or group, but it does not identify the fault.", "A konyhai aljzatok nem működnek, miközben a folyosói világítás működik. Ez segíthet a villanyszerelőnek leszűkíteni a vizsgálatot egy áramkörre vagy csoportra, de a hiba okát nem bizonyítja."),
  questions:[
    question(pair("What does the household electricity meter record?", "Mit rögzít a háztartási villanyóra?"),pair(["Protective earth continuity","Energy used","The location of cable routes"],["A védővezető folytonosságát","A felhasznált energiát","A vezetékek nyomvonalát"]),1,pair("Meters record energy consumption, commonly in kWh.", "A fogyasztásmérő az energiát rögzíti, jellemzően kWh-ban.")),
    question(pair("What is a protective earth conductor for?", "Mi a védővezető szerepe?"),pair(["Carrying the normal load current","Marking high-power outlets","Helping provide a fault-current path where required"],["Az üzemi terhelőáram vezetése","A nagy teljesítményű aljzatok jelölése","Szükség esetén áramút biztosítása hibaáram számára"]),2,pair("Protective earthing helps limit the danger from a fault involving accessible metal.", "A védőföldelés segít csökkenteni a hozzáférhető fémrészt érintő hiba veszélyét.")),
    question(pair("What can wire color alone tell you about touch safety?", "Mit bizonyít a vezeték színe a biztonságos érinthetőségről?"),pair(["Nothing conclusive","That a neutral is always safe","That old wiring follows current conventions"],["Semmi biztosat","A nullavezető mindig érinthető","A régi vezetékek mai jelöléseket követnek"]),0,pair("Wiring can be altered, mislabeled or from a different era.", "A vezetékezés lehet átalakított, hibásan jelölt vagy más korszakból származó."))
  ]
},
{
  title: pair("Protection and loads", "Védelem és terhelés"), icon:"A",
  summary: pair("Understand overloads, short circuits, leakage and protective devices.", "Értsd meg a túlterhelés, zárlat, szivárgó áram és védelem szerepét."),
  concepts:[
    section(pair("Overcurrent protection", "Túláramvédelem"),pair("A load can draw too much current for a circuit, creating an overload. A short circuit creates an unintended path with very little opposition to current, so current can rise sharply. A suitably selected breaker or fuse protects the circuit against overcurrent. Trip timing depends on the device and the size and duration of the overcurrent. Repeated trips need investigation.", "Ha a fogyasztók túl sok áramot vesznek fel egy áramkörön, túlterhelés jön létre. Zárlatkor az áram nagyon kis akadályba ütközik egy nem szándékos útvonalon, ezért az áramerősség hirtelen megnőhet. A megfelelően kiválasztott kismegszakító vagy olvadóbiztosító túláram ellen védi az áramkört. A leoldás ideje az eszköztől, valamint a túláram nagyságától és időtartamától függ. Az ismételt leoldás okát ki kell vizsgálni.")),
    section(pair("Residual current protection", "Áram-védőkapcsoló"),pair("An RCD compares current leaving and returning through the monitored conductors. An imbalance can indicate current escaping by another path. It adds protection against some faults. An RCD cannot detect every kind of electric shock. An RCBO combines residual-current and overcurrent functions.", "Az áram-védőkapcsoló (ÁVK, közismert nevén FI-relé) összehasonlítja a figyelt vezetőkön ki- és visszafolyó áramot. Az eltérés arra utalhat, hogy az áram más úton távozik. Ez bizonyos hibák ellen kiegészítő védelmet ad. Az ÁVK nem érzékel minden típusú áramütést. A kombinált RCBO túláramvédelmet is ellát."))
  ],
  example:pair("A 2 kW heater and a 1.8 kW kettle total 3.8 kW if both draw their stated power together. Explore the load model to see how adding devices changes the estimate.", "Egy 2 kW-os fűtőtest és egy 1,8 kW-os vízforraló együtt 3,8 kW-ot vesz fel, ha mindkettő a megadott teljesítménnyel működik. A terhelési modellben nézd meg, hogyan változik a becslés további készülékekkel."),
  lab:"load",
  questions:[
    question(pair("What is a typical breaker designed to detect?", "Mit érzékel egy hagyományos kismegszakító?"),pair(["Excess current","Every electrical shock","The room temperature"],["Túláramot","Minden áramütést","A helyiség hőmérsékletét"]),0,pair("A breaker helps protect against overcurrent from overloads and short circuits.", "A kismegszakító a túlterhelés és zárlat okozta túláram ellen véd.")),
    question(pair("What does an RCD look for?", "Mit figyel az áram-védőkapcsoló?"),pair(["The total kWh on the meter","An imbalance between monitored outgoing and returning currents","How many devices are plugged in"],["A mérőn lévő összes kWh-t","Az eltérést a figyelt ki- és visszafolyó áramok között","A csatlakoztatott készülékek számát"]),1,pair("A difference can indicate current flowing through an unintended path.", "Az eltérés nem szándékos áramútra utalhat.")),
    question(pair("What is appropriate after repeated protective-device trips?", "Mi a helyes teendő ismételt leoldás után?"),pair(["Hold the device in the on position","Replace it with a higher-rated device","Stop using the affected equipment or circuit and get it checked"],["Tartsd kézzel bekapcsolt állásban","Cseréld nagyobb névleges értékű eszközre","Ne használd az érintett készüléket vagy áramkört, és vizsgáltasd meg"]),2,pair("Repeated trips are a symptom to investigate. The protective rating is part of the circuit design.", "Az ismételt leoldás kivizsgálandó tünet. A védelem névleges értéke az áramkör tervezésének része."))
  ]
},
{
  title:pair("Everyday home tasks","Hétköznapi otthoni feladatok"), icon:"✓",
  summary:pair("Check cords, read labels and choose a suitable replacement bulb.","Ellenőrizd a kábeleket, olvasd a címkéket, és válassz megfelelő csereizzót."),
  concepts:[
    section(pair("Bulbs and accessible parts", "Izzók és hozzáférhető részek"),pair("If the manufacturer allows user replacement, follow its instructions. For an intact plug-in lamp, switch it off, unplug it and let the bulb cool. Choose the correct base and voltage and stay within the fixture’s stated wattage. Report damaged contacts, a broken bulb base or a damaged fixture.", "Ha a gyártó engedélyezi a felhasználói cserét, kövesd az útmutatót. Egy ép, dugvillás lámpát kapcsolj ki, húzz ki, és hagyd kihűlni. Válassz megfelelő foglalatú és feszültségű izzót, a lámpatest megadott teljesítményhatárán belül. Sérült érintkező, beletört izzófej vagy sérült lámpatest esetén kérj segítséget.")),
    section(pair("Portable equipment and extension leads", "Hordozható eszközök és hosszabbítók"),pair("Inspect accessible plugs and cords for cracks, cuts or heat damage. Take damaged items out of use. Read load and environment ratings, follow the manufacturer’s directions about cable reels and avoid chaining power strips. Use the appliance instructions when choosing a supply.", "A hozzáférhető dugvillákon és kábeleken keress repedést, vágást vagy hőkárosodást. A sérült eszközt vond ki a használatból. Ellenőrizd a terhelési és környezeti besorolást, kövesd a kábeldob gyártói utasításait, és ne fűzz elosztókat egymásba. A csatlakoztatásnál kövesd a készülék útmutatóját."))
  ],
  example: pair("A plug-in reading lamp calls for an E27 bulb with a maximum rating of 10 W. Check the bulb base and actual input watts, and confirm any dimmer or enclosed-fixture requirements in the lamp manual.", "Egy dugvillás olvasólámpa E27-es foglalatú, legfeljebb 10 W-os izzót kér. Ellenőrizd a foglalatot és a tényleges felvett teljesítményt, valamint a fényerő-szabályozóra vagy zárt lámpatestre vonatkozó gyártói feltételeket."),
  questions:[
    question(pair("Which power value matters for a fixture’s wattage limit?", "Melyik teljesítményérték számít a lámpatest megadott határához?"),pair(["The bulb’s actual input watts","The equivalent brightness claim","The light output in lumens"],["Az izzó tényleges felvett teljesítménye wattban","A fényerő-egyenérték","A fényáram lumenben"]),0,pair("The wattage limit refers to actual input power. Fit and compatibility still matter.", "A határérték a tényleges felvett teljesítményre vonatkozik. A foglalat és az egyéb kompatibilitás is számít.")),
    question(pair("What do you do with a cracked plug or cut cable?", "Mi a teendő repedt dugvillával vagy elvágott kábellel?"),pair(["Keep using it at lower power","Take it out of use and arrange replacement or repair","Tape it while plugged in"],["Használd tovább kisebb teljesítménnyel","Vond ki a használatból, és intézd a cserét vagy javítást","Csatlakoztatva ragaszd körbe"]),1,pair("Damaged insulation or fittings can expose live parts or overheat.", "A sérült szigetelés vagy szerelvény feszültség alatt álló részeket tehet szabaddá vagy túlmelegedhet.")),
    question(pair("Before changing a user-replaceable bulb in an intact plug-in lamp, what should you do?", "Mit tegyél izzócsere előtt, ha egy ép, dugvillás lámpában a felhasználó cserélheti az izzót?"),pair(["Leave it plugged in to check the new bulb sooner","Loosen the lamp socket","Switch off, unplug and allow it to cool"],["Hagyd bedugva, hogy gyorsabban kipróbálhasd az új izzót","Lazítsd meg a foglalatot","Kapcsold ki, húzd ki, és hagyd kihűlni"]),2,pair("This removes the supply to the plug-in lamp and reduces burn risk.", "Így megszűnik a dugvillás lámpa tápellátása, és kisebb az égési sérülés veszélye."))
  ]
},
{
  title:pair("Troubleshooting at home","Hibák felismerése otthon"),icon:"?",
  summary:pair("Gather useful clues and decide when to stop and get help.","Gyűjts hasznos megfigyeléseket, és ismerd fel, mikor kell segítséget kérni."),
  concepts:[
    section(pair("Describe the scope", "A hiba hatókörének leírása"),pair("Without opening equipment, note what stopped working, which rooms are affected, what was running and when it happened. A wider outage can be checked against a utility outage notice. Record any visible trip indication or label from outside the distribution board.", "A berendezések felnyitása nélkül jegyezd fel, mi állt le, mely helyiségeket érinti, mi működött éppen, és mikor történt. Kiterjedt áramszünetnél nézd meg a szolgáltató áramszüneti tájékoztatóját. Az elosztón kívülről látható leoldási jelzést és feliratot írd fel.")),
    section(pair("Look for patterns safely", "Ismerd fel a mintázatot biztonságosan"),pair("A fault following one appliance suggests a different starting point for investigation than several unrelated devices failing in one room. Report the pattern as an observation. Tingling from an appliance, visible burning or water near electrical parts calls for immediate distance and professional help.", "Ha a hiba mindig egy készüléknél jelentkezik, az más kiindulópontot adhat a vizsgálathoz, mint amikor több különböző eszköz áll le egy helyiségben. A mintázatot megfigyelésként add tovább. Ha egy készülék érintése bizsergést okoz, égésnyom látszik, vagy víz került a villamos részek közelébe, húzódj távol, és kérj szakmai segítséget."))
  ],
  example:pair("A breaker trips each time a heater is used in the same room. Stop using the heater and affected circuit and tell the electrician when it trips, what else was running and what the circuit label says.", "Egy kismegszakító minden alkalommal leold, amikor ugyanabban a helyiségben bekapcsolod a fűtőtestet. Ne használd tovább a fűtőtestet és az érintett áramkört. Mondd el a villanyszerelőnek, mikor old le, mi működött még, és mi az áramkör felirata."),
  questions:[
    question(pair("Which detail is most useful to an electrician investigating repeated trips?", "Melyik adat a leghasznosabb a többszöri leoldást vizsgáló villanyszerelőnek?"),pair(["What was running and when the trip happened","The wall paint color","The outlet’s external brand alone"],["Mi működött, és mikor történt a leoldás","A falfesték színe","Csak az aljzat látható márkája"]),0,pair("Timing and running loads help narrow the investigation.", "Az időpont és a működő fogyasztók segítenek szűkíteni a vizsgálatot.")),
    question(pair("A metal appliance gives a tingling sensation. What should you do?", "Egy fémházas készülék érintése bizsergést okoz. Mi a teendő?"),pair(["Touch it again to see if it repeats","Keep using it with gloves","Keep clear and get professional help"],["Érintsd meg újra, hogy megismétlődik-e","Használd tovább kesztyűben","Maradj távol, és kérj szakmai segítséget"]),2,pair("Tingling can signal electric shock. Avoid further contact.", "A bizsergés áramütésre utalhat. Kerüld a további érintést.")),
    question(pair("What does one room losing power tell you for certain?", "Mit bizonyít biztosan az, hogy egyetlen helyiségben ment el az áram?"),pair(["The breaker needs replacement","The observed outage scope only","The wiring has a short circuit"],["Ki kell cserélni a kismegszakítót","Csak az áramszünet megfigyelt hatókörét","Zárlatos a vezetékezés"]),1,pair("The pattern is evidence to report. Several causes could produce it.", "A megfigyelt mintázatot érdemes továbbadni. Többféle ok idézheti elő."))
  ]
},
{
  title:pair("Planning electrical work","Villanyszerelés tervezése"),icon:"＋",
  summary:pair("Scope common jobs and understand professional testing and handover.","Határozd meg a gyakori munkák körét, és ismerd meg az ellenőrzést és átadást."),
  concepts:[
    section(pair("Describe the job and environment","A feladat és a környezet leírása"),pair("For new outlets, lighting or an appliance circuit, record intended locations, equipment ratings and expected use. Bathrooms, outdoor areas, cookers, EV chargers and solar or battery systems need job-specific design and verification. Professionals account for environmental exposure, cable routes, load, protective devices and local requirements.", "Új aljzat, világítás vagy készülékáramkör esetén írd fel a tervezett helyeket, a készülékek névleges adatait és a várható használatot. A fürdőszoba, kültér, tűzhely, elektromosautó-töltő, napelem és akkumulátor egyedi tervezést és ellenőrzést igényel. A szakember figyelembe veszi a környezetet, a nyomvonalat, a terhelést, a védelmet és a helyi előírásokat.")),
    section(pair("Verification and handover","Ellenőrzés és átadás"),pair("Depending on the job, an electrician inspects the work and verifies continuity, insulation, polarity and protective operation with suitable instruments. Ask for updated labels and the documentation appropriate to the work. The route to doing fixed wiring is supervised practical training and any required local credentials.", "A munka jellegétől függően a villanyszerelő szemrevételezi a szerelést, és megfelelő műszerrel ellenőrzi a folytonosságot, szigetelést, polaritást és a védelem működését. Kérd a frissített feliratokat és a munkához tartozó dokumentációt. A rögzített hálózat szereléséhez felügyelt gyakorlat és az előírt helyi képesítés vagy jogosultság szükséges."))
  ],
  example:pair("For an outdoor outlet, tell the electrician where it would go, what it would power and how exposed it would be to moisture or damage. Ask how the new circuit or outlet will be verified and documented.", "Kültéri aljzathoz mondd el a villanyszerelőnek, hová kerülne, mit táplálna, és mennyire lenne kitéve nedvességnek vagy sérülésnek. Kérdezz rá, hogyan ellenőrzi és dokumentálja az új áramkört vagy aljzatot."),
  questions:[
    question(pair("What information helps plan a new appliance circuit?", "Milyen információ segít egy új készülékáramkör tervezésében?"),pair(["Only the appliance color","The model, rating, intended location and use","Only the length of the plug cord"],["Csak a készülék színe","A típus, névleges adatok, tervezett hely és használat","Csak a dugvillás kábel hossza"]),1,pair("Design depends on the equipment, the load and where it will operate.", "A tervezés függ a berendezéstől, a terheléstől és a működési helytől.")),
    question(pair("A new outdoor outlet powers a lamp. What does that show?", "Egy új kültéri aljzatról működik egy lámpa. Mit igazol ez?"),pair(["All protective checks are complete","The outlet is suitable for every outdoor load","It supplies the lamp under that condition"],["Minden védelmi ellenőrzés lezárult","Az aljzat minden kültéri terhelésre megfelel","Az adott körülmények között táplálja a lámpát"]),2,pair("Functional operation is one observation. The installation requires appropriate verification.", "A működés egyetlen megfigyelés. A szerelést megfelelő vizsgálatokkal kell ellenőrizni.")),
    question(pair("What should you ask for at handover?", "Mit érdemes elkérni az átadáskor?"),pair(["Updated circuit labels and the documentation appropriate to the job","Just a photo of the tools","Permission to skip inspection"],["Naprakész áramköri feliratokat és a munkához tartozó dokumentációt","Csak egy képet a szerszámokról","Engedélyt az ellenőrzés kihagyására"]),0,pair("Records help occupants and future electricians understand what was done.", "A dokumentáció a lakóknak és a későbbi szerelőknek is segít megérteni az elvégzett munkát."))
  ]
}
];
const exam = [
  question(pair("A socket is warm and has a scorched mark. What is the next step?", "Egy aljzat meleg és égésnyomos. Mi a következő lépés?"),pair(["Stop using it and get it inspected","Test it with a different appliance","Clean the mark and keep using it"],["Ne használd, és vizsgáltasd meg","Próbáld ki egy másik készülékkel","Tisztítsd le, és használd tovább"]),0,pair("Heat and scorching can indicate a dangerous connection fault.", "A melegedés és az égésnyom veszélyes kötési hibára utalhat.")),
  question(pair("An ideal resistor draws 2 A at 8 V. What is its power?", "Egy ideális ellenálláson 8 V mellett 2 A folyik. Mekkora a teljesítménye?"),pair(["4 W","16 W","10 W"],["4 W","16 W","10 W"]),1,pair("Power equals voltage times current: 8 × 2 = 16 W.", "A teljesítmény a feszültség és az áram szorzata: 8 × 2 = 16 W.")),
  question(pair("Two lamps have independent parallel branches. You open branch A. What happens to lamp B?", "Két lámpa független párhuzamos ágakon van. Megszakítod az A ágat. Mi történik a B lámpával?"),pair(["It loses its current path","It becomes a voltage source","It keeps its own path and stays on"],["Megszűnik az áramútja","Feszültségforrássá válik","Megmarad a saját áramútja, és világít"]),2,pair("Branch B remains connected across the source.", "A B ág továbbra is csatlakozik a forrás két pontjához.")),
  question(pair("The distribution board lists separate kitchen and lighting circuits. What is it doing?", "Az elosztón külön konyhai és világítási áramkör szerepel. Mi az elosztó szerepe?"),pair(["Recording the household’s energy bill","Dividing the supply among circuits","Guaranteeing every outlet is on the kitchen circuit"],["Rögzíti a háztartás energiaszámláját","Elosztja a betáplálást az áramkörök között","Biztosítja, hogy minden aljzat a konyhai áramkörön legyen"]),1,pair("The distribution board supplies and houses protection for branch circuits.", "Az elosztótábla táplálja az áramköröket és helyet ad a védelmi eszközöknek.")),
  question(pair("Some outgoing current returns along an unintended path. Which device detects the imbalance?", "A kimenő áram egy része nem szándékos úton tér vissza. Melyik eszköz érzékeli a különbséget?"),pair(["The energy meter","A plain wall switch","An RCD"],["A fogyasztásmérő","Egy egyszerű fali kapcsoló","Az áram-védőkapcsoló"]),2,pair("An RCD responds to a difference between outgoing and returning monitored currents.", "Az ÁVK a figyelt ki- és visszafolyó áram különbségére reagál.")),
  question(pair("An intact plug-in fixture allows bulb replacement and specifies E27, 10 W max. Which option matches those two limits?", "Egy ép, dugvillás lámpatestnél cserélhető az izzó. E27-es foglalatot és legfeljebb 10 W-ot ír elő. Melyik felel meg ennek a két feltételnek?"),pair(["E27, 8 W","E14, 8 W","E27, 14 W"],["E27, 8 W","E14, 8 W","E27, 14 W"]),0,pair("The base must match, and actual input power must stay within the stated limit.", "A foglalatnak egyeznie kell, és a tényleges felvett teljesítménynek a határon belül kell maradnia.")),
  question(pair("The same circuit trips several times when a heater starts. What should you do?", "Ugyanaz az áramkör többször leold, amikor elindul egy fűtőtest. Mi a teendő?"),pair(["Reset it every time","Stop using the heater and affected circuit, and report the pattern","Swap the breaker for a larger one"],["Minden alkalommal kapcsold vissza","Ne használd a fűtőtestet és az érintett áramkört, és jelezd a mintázatot","Cseréld nagyobbra a kismegszakítót"]),1,pair("Repeated trips require investigation. The timing is useful information for the electrician.", "Az ismételt leoldást ki kell vizsgálni. Az időzítés hasznos információ a villanyszerelőnek.")),
  question(pair("A new bathroom outlet powers a hair dryer. What else matters at handover?", "Egy új fürdőszobai aljzatról működik a hajszárító. Mi fontos még az átadáskor?"),pair(["Only that the outlet matches the paint","Only the hair dryer’s brand","Appropriate verification and documentation for the work"],["Csak az, hogy az aljzat illik-e a festéshez","Csak a hajszárító márkája","A munkához tartozó ellenőrzés és dokumentáció"]),2,pair("Operating a load cannot show whether the required protections work correctly.", "Egy fogyasztó működése nem mutatja meg, hogy az előírt védelmek megfelelően működnek-e."))
];
const conceptIds = [
  ['hazards','isolation'], ['ohm-law','power-energy'], ['closed-loop','topology'], ['distribution','conductors'],
  ['overcurrent','rcd'], ['bulbs','cords'], ['fault-scope','fault-patterns'], ['job-planning','verification']
];
const concepts = new Map(lessons.flatMap((lesson,i) => lesson.concepts.map((concept,j) =>
  [conceptIds[i][j], {...concept, lesson:i}]
)));
const lessonTags = [
  ['hazards','isolation','hazards'], ['ohm-law','power-energy','ohm-law'], ['closed-loop','topology','topology'],
  ['distribution','conductors','conductors'], ['overcurrent','rcd','overcurrent'], ['bulbs','cords','bulbs'],
  ['fault-scope','fault-patterns','fault-scope'], ['job-planning','verification','verification']
];
const examTags = ['hazards','power-energy','topology','distribution','rcd','bulbs','fault-patterns','verification'];
const casebook = [
  {
    id:'reading-lamp', icon:'!',
    title:pair("A lamp that flickers","Egy villogó lámpa"),
    description:pair("A desk lamp flickers and the cord looks damaged. Decide what to do and what information to pass on.","Villog az asztali lámpa, és sérültnek látszik a kábel. Döntsd el, mit teszel, és milyen információt adsz tovább."),
    steps:[
      ['cords', question(pair("You can see a split in the cord insulation. What action is appropriate?","Repedést látsz a kábel szigetelésén. Mi a helyes teendő?"),
        pair(["Take the lamp out of use and arrange repair or replacement","Cover the split and continue using it","Run the lamp for a minute to see whether it gets warm"],["Vond ki a lámpát a használatból, és intézd a javítást vagy cserét","Fedd le a repedést, és használd tovább","Járasd a lámpát egy percig, hogy kiderüljön, melegszik-e"]),0,
        pair("Visible damage is enough to stop using the lamp. Avoid touching the damaged section.","Már a látható sérülés elég ahhoz, hogy ne használd tovább a lámpát. A sérült részt ne érintsd meg."))],
      ['isolation', question(pair("The light is off. Is the damaged cord safe to handle?","A lámpa nem világít. Biztonságosan megfogható a sérült kábel?"),
        pair(["Yes, the bulb would glow if any part were energized","No. A dark bulb gives no assurance that the cord is de-energized","Yes, if the lamp switch is off as well"],["Igen, az izzó világítana, ha bármi feszültség alatt lenne","Nem. A kialudt izzó nem igazolja, hogy a kábel feszültségmentes","Igen, ha a lámpa kapcsolója is ki van kapcsolva"]),1,
        pair("A lamp can be dark because of an open switch or a fault while supply is still present at the cord.","A lámpa nyitott kapcsoló vagy hiba miatt is kialudhat, miközben a kábel még feszültség alatt van."))],
      ['fault-scope', question(pair("What should your report include?","Mit tartalmazzon a hibabejelentés?"),
        pair(["A guess about which internal component has failed","A claim that the outlet is faulty","Where the damage is and when the flickering was noticed"],["Egy találgatást a meghibásodott belső alkatrészről","Azt az állítást, hogy az aljzat hibás","A sérülés helyét és azt, hogy mikor észlelted a villogást"]),2,
        pair("Observed symptoms and their timing are useful clues without assuming the cause.","A megfigyelt tünetek és az időpont hasznosak a hiba okának feltételezése nélkül."))]
    ]
  },
  {
    id:'battery-model', icon:'Ω',
    title:pair("Two lamps on a virtual bench","Két lámpa a virtuális munkapadon"),
    description:pair("Predict what happens in an ideal battery circuit. Use the circuit bench to check your reasoning.","Jósold meg, mi történik egy ideális elemes áramkörben. Ellenőrizd a gondolatmeneted az áramköri gyakorlóban."),
    lab:'circuit',
    steps:[
      ['closed-loop', question(pair("An open switch interrupts the only path through a virtual battery and lamp. What happens to current in that path?","Egy nyitott kapcsoló megszakítja a virtuális elem és a lámpa egyetlen áramútját. Mi történik az árammal?"),
        pair(["It stays the same","It increases","It stops"],["Változatlan marad","Nő","Megszűnik"]),2,
        pair("A complete conducting path is needed for sustained current.","A tartós áramfolyáshoz teljes, zárt áramút szükséges."))],
      ['topology', question(pair("With two equal lamps in parallel on an ideal 6 V source, what is the voltage across each branch?","Két azonos lámpa párhuzamosan csatlakozik egy ideális 6 V-os forráshoz. Mekkora a feszültség az egyes ágakon?"),
        pair(["6 V","3 V","12 V"],["6 V","3 V","12 V"]),0,
        pair("Both branches span the same pair of source terminals, so each has 6 V across it.","Mindkét ág ugyanahhoz a két kapocshoz csatlakozik, ezért mindkettőn 6 V a feszültség."))],
      ['power-energy', question(pair("An ideal load draws 0.5 A at 6 V. How much energy does it use in 2 hours at that steady power?","Egy ideális fogyasztó 6 V feszültségen 0,5 A-t vesz fel. Mennyi energiát használ 2 óra alatt állandó teljesítmény mellett?"),
        pair(["3 Wh","6 Wh","12 Wh"],["3 Wh","6 Wh","12 Wh"]),1,
        pair("Power is 6 × 0.5 = 3 W. Multiply by 2 h to get 6 Wh.","A teljesítmény 6 × 0,5 = 3 W. Szorozd meg 2 órával: az energia 6 Wh."))]
    ]
  },
  {
    id:'garden-outlet', icon:'⌂',
    title:pair("An outlet for the garden","Aljzat a kertbe"),
    description:pair("You want an outdoor outlet. Prepare useful information for the electrician, then think through handover.","Kültéri aljzatot szeretnél. Gyűjts hasznos információt a villanyszerelőnek, és gondold végig az átadást."),
    steps:[
      ['job-planning', question(pair("Which details should you share before the visit?","Melyik adatokat oszd meg a kiszállás előtt?"),
        pair(["The outlet cover color alone","The intended location, exposure to rain, and equipment you expect to use","Only how far away the garden is"],["Csak az aljzatfedél színét","A tervezett helyet, az esőnek való kitettséget és a használni kívánt készülékeket","Csak a kert távolságát"]),1,
        pair("Location, environmental exposure and expected equipment inform the job design.","A hely, a környezeti hatások és a várható készülékek segítik a tervezést."))],
      ['rcd', question(pair("Someone says an RCD makes contact with a live part safe. How should you interpret that?","Valaki azt mondja, hogy az ÁVK miatt biztonságos feszültség alatt álló részhez érni. Hogyan értelmezd ezt?"),
        pair(["An RCD can reduce risk from some faults. Keep clear of live parts.","An RCD makes any live part safe to touch.","A breaker and an RCD make live contact safe together."],["Az ÁVK bizonyos hibáknál csökkenti a kockázatot. Feszültség alatt álló részt ne érints meg.","Az ÁVK minden feszültség alatt álló részt érinthetővé tesz.","A kismegszakító és az ÁVK együtt biztonságossá teszi az érintést."]),0,
        pair("An RCD reacts to an imbalance. Some shock situations cause no detectable imbalance.","Az ÁVK áramkülönbségre reagál. Bizonyos áramütéseknél nincs érzékelhető különbség."))],
      ['verification', question(pair("A plug-in lamp works in the new outlet. What should you ask about at handover?","Egy dugvillás lámpa működik az új aljzatról. Mire kérdezz rá az átadáskor?"),
        pair(["Only whether the lamp looks bright enough","Only what brand the outlet is","Which checks were performed and what documentation applies"],["Csak arra, hogy elég fényes-e a lámpa","Csak az aljzat márkájára","Az elvégzett vizsgálatokra és a munkához tartozó dokumentációra"]),2,
        pair("A working lamp shows that it receives power. Appropriate verification checks the installation and its protections.","A működő lámpa jelzi, hogy kap áramot. A megfelelő vizsgálat a szerelést és a védelmeket ellenőrzi."))]
    ]
  }
];
const questionBank = new Map();
function registerQuestions(key, items, tags) {
  items.forEach((item,i) => {
    item.id = key + ':' + i;
    item.concept = tags[i];
    questionBank.set(item.id,item);
  });
}
lessons.forEach((lesson,i) => registerQuestions('lesson-'+i,lesson.questions,lessonTags[i]));
registerQuestions('final',exam,examTags);
casebook.forEach(entry => registerQuestions(entry.id,entry.steps.map(step => step[1]),entry.steps.map(step => step[0])));
const circuitReviewItems = [
  ['topology',pair('Two branches share a 6 V supply. Switch A opens. Which lamp still shines?','Két ág közös 6 V-os tápról működik. Az A kapcsoló nyit. Melyik lámpa világít tovább?'),
    pair('Branch 1: switch A and desk lamp\nBranch 2: switch B and reading lamp\nSwitch B stays closed','1. ág: A kapcsoló és asztali lámpa\n2. ág: B kapcsoló és olvasólámpa\nA B kapcsoló zárva marad'),
    pair(['Only the desk lamp','Only the reading lamp','Both lamps go out'],['Csak az asztali lámpa','Csak az olvasólámpa','Mindkettő kialszik']),1,
    pair('Opening branch 1 interrupts its path. Branch 2 still has a closed path to the supply.','Az 1. ág megszakad. A 2. ágnak továbbra is zárt útja van a táphoz.')],
  ['topology',pair('A single loop feeds two bedside lamps. What happens when the only switch opens?','Egyetlen hurok táplál két éjjeli lámpát. Mi történik, ha az egyetlen kapcsoló nyit?'),
    pair('+ → switch → left lamp → right lamp → −','+ → kapcsoló → bal lámpa → jobb lámpa → −'),
    pair(['Only the left lamp goes out','Only the right lamp goes out','Both lamps go out'],['Csak a bal lámpa alszik ki','Csak a jobb lámpa alszik ki','Mindkettő kialszik']),2,
    pair('Both lamps use the same path. Opening the switch interrupts current to both.','Mindkét lámpa ugyanazt az áramutat használja. A kapcsoló nyitása mindkettőn megszakítja az áramot.')],
  ['closed-loop',pair('The reading lamp is dark even with its switch closed. Which connection completes its only path?','Az olvasólámpa zárt kapcsoló mellett is sötét. Mi zárja az egyetlen áramutat?'),
    pair('+ → closed switch → lamp → gap → −','+ → zárt kapcsoló → lámpa → megszakítás → −'),
    pair(['Lamp output to supply −','Lamp output back to lamp input','Supply + straight to supply −'],['A lámpa kimenete a táp − pontjára','A lámpa kimenete a lámpa bemenetére','A táp + és − pontja közvetlenül']),0,
    pair('The return connection closes the path through the lamp. Connecting supply + directly to − would cause a short circuit.','A visszatérő vezeték zárja a lámpán át vezető áramutat. A táp + és − pontjának közvetlen összekötése rövidzárlatot okozna.')],
  ['overcurrent',pair('A virtual supply cuts out only when B closes. Which branch explains it?','A virtuális táp csak a B kapcsoló zárásakor kapcsol le. Melyik ág magyarázza ezt?'),
    pair('Branch 1: + → lamp → −\nBranch 2: + → switch B → −','1. ág: + → lámpa → −\n2. ág: + → B kapcsoló → −'),
    pair(['Branch 1, because the lamp draws current','Branch 2, because it joins the supply without a load','Neither, because the branches are separate'],['Az 1. ág, mert a lámpa áramot vesz fel','A 2. ág, mert fogyasztó nélkül köti össze a tápot','Egyik sem, mert az ágak külön vannak']),1,
    pair('Closing B creates a path with no load between the supply terminals. That is a short circuit in this ideal model.','A B zárása fogyasztó nélküli utat hoz létre a táp két pontja között. Az ideális modellben ez rövidzárlat.')]
];
registerQuestions('circuit-review',circuitReviewItems.map(([,prompt,diagram,options,answer,why]) =>
  ({...question(prompt,options,answer,why),diagram})),circuitReviewItems.map(([concept]) => concept));
const twoLampReview = {
  ...question(
    pair('The platform lamp has been unplugged. Which change lets the signal lamp still shine at full brightness when the switch closes?','A peronlámpát kihúzták. Melyik változtatással világíthat továbbra is teljes fényerővel a jelzőlámpa a kapcsoló zárásakor?'),
    pair(['Put the signal lamp before the platform socket in the same path','Give each lamp its own path from the switch to supply −','Keep both lamps in one path and move the switch closer to the signal lamp'],
      ['Tedd a jelzőlámpát a peronlámpa foglalata elé ugyanazon az áramúton','Adj mindkét lámpának saját áramutat a kapcsolótól a táp − pontjáig','Hagyd a két lámpát egy áramúton, és tedd közelebb a kapcsolót a jelzőlámpához']),1,
    pair('The lamps can share a switch. Separate paths after it let current flow through the signal lamp even when the platform socket is open.','A két lámpának lehet közös kapcsolója. Ha utána külön áramúton vannak, a jelzőlámpán akkor is folyik áram, amikor a peronlámpa foglalatánál megszakad az út.')
  ),
  diagram:pair('Model railway · current wiring\n+ → switch → platform socket → signal lamp → −',
    'Modellvasút · jelenlegi bekötés\n+ → kapcsoló → peronlámpa foglalata → jelzőlámpa → −')
};
registerQuestions('two-lamp-review',[twoLampReview],['topology']);
// Questions about what the workshop levels teach: two-way and master switches, meter readings, and the RCD test button.
const workshopReviewItems = [
  ['topology',{...question(
    pair('Two-way switches at the top and bottom of the stairs control one light. The light is on. What happens when you flip either switch?','A lépcső tetején és alján egy-egy váltókapcsoló vezérli ugyanazt a lámpát. A lámpa ég. Mi történik, ha bármelyik kapcsolót átváltod?'),
    pair(['It goes off, and flipping either switch again turns it back on','It goes off only if you flip the downstairs switch','Nothing changes until both switches are flipped'],
      ['Kialszik, és bármelyik kapcsoló újbóli átváltása visszakapcsolja','Csak akkor alszik ki, ha a lenti kapcsolót váltod át','Semmi sem változik, amíg mindkét kapcsolót át nem váltod']),0,
    pair('Each two-way switch chooses which strapper wire carries the current. Changing either one breaks or completes the path.','Mindkét váltókapcsoló azt választja ki, melyik összekötő vezetéken folyik az áram. Bármelyik átváltása megszakítja vagy zárja az áramutat.')),
    diagram:pair('+ → switch 1 C → strappers L1 and L2 → switch 2 C → lamp → −','+ → 1. kapcsoló C → L1 és L2 összekötő → 2. kapcsoló C → lámpa → −')}],
  ['topology',{...question(
    pair('A master switch feeds two room switches. The master is open and both room switches are closed. Which lamps shine?','Egy főkapcsoló két helyiségkapcsolót táplál. A főkapcsoló nyitva van, mindkét helyiségkapcsoló zárva. Melyik lámpa világít?'),
    pair(['Both lamps','Neither lamp','Only the lamp closest to the supply'],['Mindkét lámpa','Egyik sem','Csak a táphoz legközelebbi lámpa']),1,
    pair('The master switch is in series with both branches, so opening it breaks every path whatever the room switches do.','A főkapcsoló mindkét ággal sorba van kötve, ezért nyitva minden áramutat megszakít, bárhogy állnak a helyiségkapcsolók.')),
    diagram:pair('+ → master → switch A → lamp A → −\n+ → master → switch B → lamp B → −\nMaster open · A and B closed','+ → főkapcsoló → A kapcsoló → A lámpa → −\n+ → főkapcsoló → B kapcsoló → B lámpa → −\nFőkapcsoló nyitva · A és B zárva')}],
  ['fault-patterns',question(
    pair('With the power off, your meter on ohms shows OL across a lamp. What does that tell you?','Kikapcsolt áramnál az ellenállásmérésre állított műszer OL-t mutat egy lámpa két pontja között. Mit jelent ez?'),
    pair(['The lamp is open: there is no path through it','The lamp is short-circuited','The lamp is working normally at 0 Ω'],['A lámpa szakadt: nincs rajta át áramút','A lámpa rövidre van zárva','A lámpa rendben van, 0 Ω-mal']),0,
    pair('OL means the resistance is too high to measure, so there is no path. A working lamp shows a resistance, 12 Ω in the workshop model.','Az OL azt jelenti, hogy az ellenállás túl nagy a méréshez, vagyis nincs áramút. Egy működő lámpa mérhető ellenállást mutat, a műhely modelljében 12 Ω-ot.'))],
  ['verification',question(
    pair('With the power off, your meter beeps and shows 0 Ω between the two ends of a wire. What does that mean?','Kikapcsolt áramnál a műszer sípol, és 0 Ω-ot mutat egy vezeték két vége között. Mit jelent ez?'),
    pair(['The wire is broken','The wire is continuous: a conductor joins its ends','The wire is still live'],['A vezeték szakadt','A vezeték folytonos: a két végét vezető köti össze','A vezeték még feszültség alatt van']),1,
    pair('A beep near 0 Ω means continuity. Resistance readings only make sense with the power off.','A sípolás közel 0 Ω mellett folytonosságot jelez. Az ellenállásmérés csak kikapcsolt áramnál ad értelmes eredményt.'))],
  ['rcd',question(
    pair('What is the T button on an RCD for?','Mire való a FI relén lévő T gomb?'),
    pair(['Checking that it trips: press it every few months, then reset it','Turning the power back on after a trip','Testing the bulbs on that circuit'],['Annak ellenőrzésére, hogy leold-e: néhány havonta nyomd meg, majd kapcsold vissza','Leoldás után az áram visszakapcsolására','Az áramkör izzóinak tesztelésére']),0,
    pair('The test button creates a small, deliberate leak. If the RCD does not trip, have an electrician check it.','A tesztgomb kis, szándékos szivárgást hoz létre. Ha a FI relé ilyenkor nem old le, ellenőriztesd villanyszerelővel.'))]
];
registerQuestions('workshop-review',workshopReviewItems.map(([,item]) => item),workshopReviewItems.map(([concept]) => concept));
const labInfo = {
  ohm: [pair("Ohm’s law", "Ohm törvénye"), pair("Move both sliders to see how a virtual resistor responds to different voltages and resistances.", "Mozgasd a két csúszkát, és figyeld meg, hogyan reagál a virtuális ellenállás különböző feszültség- és ellenállásértékekre.")],
  circuit: [pair("Circuit bench", "Áramköri gyakorló"), pair("Open and close each switch. Compare the same settings in series and parallel.", "Nyisd és zárd a két kapcsolót. Hasonlítsd össze ugyanazokat a beállításokat soros és párhuzamos kapcsolásban.")],
  energy: [pair("Energy and runtime","Energia és üzemidő"), pair("Change the power and runtime of a steady load. Compare power in watts with energy in kilowatt-hours.","Változtasd egy állandó terhelés teljesítményét és üzemidejét. Hasonlítsd össze a wattban mért teljesítményt a kilowattórában mért energiával.")],
  load: [pair("Load calculator", "Terheléskalkulátor"), pair("Select appliances to see their combined power and an approximate current for an ideal 230 V resistive load. Nameplate data and real loads can differ from this model.", "Válassz készülékeket az összteljesítmény és egy ideális, 230 V-os ohmos terhelés becsült áramának megtekintéséhez. A címkeadatok és a valós terhelések eltérhetnek a modelltől.")]
};
const words = {
  skip:pair("Skip to content","Ugrás a tartalomra"), overview:pair("Overview","Áttekintés"), course:pair("Course","Tanfolyam"), practice:pair("Practice","Gyakorlás"),
  labs:pair("Interactive labs","Interaktív gyakorlatok"), assessment:pair("Final assessment","Záróteszt"), refs:pair("Glossary and sources","Fogalomtár és források"),
  progress:pair("Your progress","Haladásod"), lesson:pair("Lesson","Lecke"), lessons:pair("Course lessons","Tananyag"),
  lab:pair("Simulation","Szimuláció"), quiz:pair("Knowledge check","Tudáspróba"), passed:pair("Passed","Sikeres"), retry:pair("Try again","Újrapróbálom"),
  submit:pair("Check answers","Válaszok ellenőrzése"), correct:pair("Correct","Helyes"),
  next:pair("Next lesson","Következő lecke"), example:pair("Worked example","Kidolgozott példa"), openLab:pair("Open simulation","Szimuláció megnyitása"),
  start:pair("Start learning","Tanulás indítása"), resume:pair("Continue learning","Tanulás folytatása"), completed:pair("Course complete","Tanfolyam teljesítve"),
  mobile:pair("Course menu","Tanfolyam menüje"), storage:pair("Progress is saved in this browser.","A haladás ebben a böngészőben mentődik."),
  storageError:pair("This browser blocked local saving. Progress will last only while this page is open.","A böngésző letiltotta a helyi mentést. A haladás csak az oldal bezárásáig marad meg."),
  scope:pair("For learning and safe everyday checks. Use a qualified electrician for fixed wiring, distribution board work and live testing. Course completion records knowledge; it does not qualify you to carry out electrical installation work.","A tananyag az elméletet és a biztonságos hétköznapi ellenőrzéseket tanítja. A rögzített hálózatot, az elosztótábla szerelését és a feszültség alatti mérést bízd villanyszerelőre. A teljesítés az elméleti tudást jelzi, villanyszerelési jogosultságot nem ad.")
};

export { registerQuestions, casebook, circuitReviewItems, conceptIds, concepts, exam, labInfo, lessons, pair, questionBank, twoLampReview, words };
