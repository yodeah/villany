import { pair } from '../data.js';

// Questions 4–8 of each trade module. Choice questions keep three options, because orderedChoices
// assumes three. Numeric questions are typed and accept answers within the tolerance.
const q = (prompt, options, answer, why) => ({prompt, options, answer, why});
const n = (prompt, answer, tolerance, unit, why) => ({prompt, numeric:{answer, tolerance, unit}, why});

const moreQuestions = {
  ac:[
    n(pair('The line voltage of a 230/400 V supply is 400 V RMS. What is its peak value?','Egy 230/400 V-os hálózat vonali feszültsége 400 V effektív. Mekkora a csúcsértéke?'),566,6,'V',
      pair('Peak = RMS × √2 = 400 × 1.414 ≈ 566 V.','Csúcsérték = effektív érték × √2 = 400 × 1,414 ≈ 566 V.')),
    q(pair('A multimeter set to AC volts reads 230 V at a socket. Which value is that?','Az AC feszültségmérésre állított multiméter 230 V-ot mutat egy aljzaton. Melyik értéket látod?'),
      pair(['The RMS value','The peak value','The peak-to-peak value'],['Az effektív értéket','A csúcsértéket','A csúcstól csúcsig mért értéket']),0,
      pair('Meters display RMS on AC ranges. On a pure sine wave, even simple meters show RMS correctly.','A műszerek AC méréshatárban effektív értéket mutatnak. Tiszta szinusznál az egyszerűbb műszerek is helyesen mérik.')),
    n(pair('A 2 kW kettle runs for 15 minutes a day for 30 days. At a price of 70 Ft per kWh, what does that cost in forints?','Egy 2 kW-os vízforraló napi 15 percet működik 30 napon át. 70 Ft/kWh egységárral hány forintba kerül ez?'),1050,10,'Ft',
      pair('Energy = 2 kW × 0.25 h × 30 = 15 kWh. Cost = 15 × 70 = 1050 Ft.','Energia = 2 kW × 0,25 h × 30 = 15 kWh. Költség = 15 × 70 = 1050 Ft.')),
    q(pair('How many times each second does 50 Hz mains voltage pass through zero?','Másodpercenként hányszor halad át a nullán az 50 Hz-es hálózati feszültség?'),
      pair(['50','100','25'],['50','100','25']),1,
      pair('Each cycle crosses zero twice, so 2 × 50 = 100 times a second.','Minden periódus kétszer halad át a nullán, ezért 2 × 50 = 100-szor másodpercenként.')),
    q(pair('The same heater is fed once from 230 V RMS AC and once from 230 V DC. Which gives more heat?','Ugyanazt a fűtőtestet egyszer 230 V effektív váltakozó, egyszer 230 V egyenfeszültségről tápláljuk. Melyik ad több hőt?'),
      pair(['The AC supply','The DC supply','Both give the same heat'],['A váltakozó feszültség','Az egyenfeszültség','Mindkettő ugyanannyit']),2,
      pair('That is exactly what RMS means: the DC value with the same heating effect.','Pontosan ezt jelenti az effektív érték: az az egyenfeszültség, amely ugyanannyi hőt termel.'))
  ],
  'three-phase':[
    n(pair('The phase voltage is 230 V. What is the line voltage, to the nearest volt?','A fázisfeszültség 230 V. Mekkora a vonali feszültség, egész voltra kerekítve?'),398,3,'V',
      pair('√3 × 230 ≈ 398 V, which is rounded to the nominal 400 V.','√3 × 230 ≈ 398 V, amit a névleges 400 V-ra kerekítünk.')),
    n(pair('Resistive loads draw 10 A on L1 and 10 A on L2, and nothing on L3. What current flows in the neutral?','Ohmos terhelések L1-en 10 A-t, L2-n 10 A-t vesznek fel, L3 terheletlen. Mekkora áram folyik a nullavezetőn?'),10,0.5,'A',
      pair('The currents are 120° apart, so they only partly cancel. The phasor sum of two equal 10 A currents 120° apart is 10 A. Try it in the lab.','Az áramok 120°-kal eltoltak, ezért csak részben oltják ki egymást. Két egyenlő, 120°-kal eltolt 10 A-es áram vektoros összege 10 A. Próbáld ki a laborban.')),
    q(pair('The neutral breaks in an unbalanced three-phase installation. What can happen?','Egy kiegyenlítetlen háromfázisú berendezésben megszakad a nulla. Mi történhet?'),
      pair(['Everything switches off safely','Nothing, the neutral carried no current','The voltages shift, and lightly loaded phases can rise towards 400 V'],['Minden biztonságosan lekapcsol','Semmi, a nulla nem vezetett áramot','A feszültségek eltolódnak, a gyengén terhelt fázisokon akár 400 V felé is emelkedhet']),2,
      pair('Without a neutral, single-phase loads end up in series between lines. Appliances on lightly loaded phases can be destroyed.','Nulla nélkül az egyfázisú fogyasztók sorba kerülnek két fázis között. A gyengén terhelt fázisok készülékei tönkremehetnek.')),
    q(pair('You swap two of the three line conductors feeding a three-phase motor. What happens?','Felcseréled a háromfázisú motort tápláló három fázis közül kettőt. Mi történik?'),
      pair(['The motor turns the other way','The motor runs at half speed','The motor will not start'],['A motor ellenkező irányba forog','A motor fél fordulattal jár','A motor nem indul el']),0,
      pair('Swapping two lines reverses the phase sequence and so the direction of the rotating field. Reversing contactors do exactly this.','Két fázis cseréje megfordítja a fázissorrendet, így a forgómező irányát is. Az irányváltó mágneskapcsolók pontosan ezt teszik.')),
    q(pair('Which home appliance is most likely to need a three-phase supply?','Melyik háztartási berendezésnek van a legnagyobb eséllyel szüksége háromfázisú betáplálásra?'),
      pair(['A ceiling lamp','An 11 kW electric car charger','A phone charger'],['Mennyezeti lámpa','11 kW-os elektromosautó-töltő','Telefontöltő']),1,
      pair('11 kW is about 16 A on each of three phases. On one phase it would need about 48 A.','A 11 kW fázisonként kb. 16 A három fázison. Egy fázison kb. 48 A kellene hozzá.'))
  ],
  conductors:[
    q(pair('Which colour is the neutral conductor?','Milyen színű a nullavezető?'),pair(['Brown','Black','Blue'],['Barna','Fekete','Kék']),2,
      pair('Neutral is blue. Brown, black and grey are line conductors.','A nulla kék. A barna, a fekete és a szürke fázisvezető.')),
    q(pair('May a blue core in a cable ever be used as a line conductor, for example as a switch wire?','Használható-e egy kábel kék ere valaha fázisvezetőként, például kapcsolt fázisként?'),
      pair(['Never, under any circumstances','Only if that circuit has no neutral in the cable, and it is clearly marked at its ends','Yes, freely, colours are only suggestions'],['Soha, semmilyen körülmények között','Csak ha abban a kábelben nincs nullavezető, és a végein egyértelműen meg van jelölve','Igen, szabadon, a színek csak javaslatok']),1,
      pair('The standard allows a blue core to be reused when no neutral is needed, with marking at the terminations. Green-and-yellow can never be reused.','A szabvány megengedi a kék ér más célú használatát, ha nincs szükség nullára, a végeken jelöléssel. A zöld-sárga eret soha nem szabad másra használni.')),
    q(pair('How is a combined PEN conductor identified?','Hogyan jelölik a közös PEN-vezetőt?'),
      pair(['Plain grey','Green-and-yellow with blue markings at the ends, or blue with green-and-yellow markings','Plain brown'],['Egyszerűen szürkével','Zöld-sárga, a végein kék jelöléssel, vagy kék, zöld-sárga jelöléssel','Egyszerűen barnával']),1,
      pair('PEN carries both neutral and protective functions, so it carries both colours.','A PEN nulla- és védővezető is egyben, ezért mindkét színt viseli.')),
    q(pair('Older Hungarian installations often use aluminium conductors. Why do their connections need care?','A régebbi magyarországi szerelésekben gyakori az alumínium vezető. Miért kell vigyázni a kötéseikre?'),
      pair(['They oxidise and creep under pressure, so connections can loosen and overheat','They cannot carry alternating current','They conduct better than copper and overload the breaker'],['Oxidálódnak és nyomás alatt folynak, ezért a kötések meglazulhatnak és túlmelegedhetnek','Nem vezetik a váltakozó áramot','Jobban vezetnek a réznél, és túlterhelik a kismegszakítót']),0,
      pair('Use terminals rated for aluminium, or for joining aluminium to copper, and check old joints for heat damage.','Alumíniumhoz, illetve alumínium–réz kötéshez alkalmas kötőelemet kell használni, és a régi kötéseket hőkárosodásra kell ellenőrizni.')),
    q(pair('How much current does the protective conductor (PE) carry in normal operation?','Mekkora áramot vezet a védővezető (PE) normál üzemben?'),
      pair(['The full load current','Half the load current','Essentially none: it carries current only when there is a fault'],['A teljes terhelőáramot','A terhelőáram felét','Lényegében semmit: csak hiba esetén vezet áramot']),2,
      pair('PE is there for faults. Current on PE in normal use points to a wiring fault or a leakage.','A PE a hibák esetére van. Ha normál üzemben áram folyik rajta, az bekötési hibára vagy szivárgásra utal.'))
  ],
  symbols:[
    q(pair('On an installation plan, a cable line crossed by one slash with the number 5 beside it means…','Szerelési rajzon az egy ferde vonással és mellette 5-ös számmal jelölt kábelvonal azt jelenti, hogy…'),
      pair(['The cable is 5 m long','The circuit is fused at 5 A','The cable has five cores'],['A kábel 5 m hosszú','Az áramkör 5 A-rel van biztosítva','A kábel öteres']),2,
      pair('Instead of drawing many ticks, one slash and a number gives the number of conductors.','Sok vonás helyett egy ferde vonás és egy szám adja meg az erek számát.')),
    q(pair('In a circuit diagram, a circle with an X inside it stands for…','Áramutas rajzon a kör, benne X-szel, ezt jelöli:'),
      pair(['A lamp','A socket outlet','A motor'],['Lámpa','Dugaszolóaljzat','Motor']),0,
      pair('The crossed circle is the lamp symbol of IEC 60617.','Az áthúzott kör az IEC 60617 szerinti lámpajel.')),
    q(pair('In what state are contacts drawn in a control circuit diagram?','Milyen állapotban rajzolják az érintkezőket a vezérlési rajzon?'),
      pair(['The state they are in while the machine runs','At rest: no power, no button pressed','Whichever looks tidier'],['Abban az állapotban, ahogy a gép járása közben vannak','Nyugalmi helyzetben: táp nélkül, nyomógomb megnyomása nélkül','Ahogy áttekinthetőbb']),1,
      pair('Drawing everything at rest means a normally closed STOP really is drawn closed and START open.','Mivel minden nyugalmi helyzetben van rajzolva, a bontó STOP zárva, a záró START nyitva látszik.')),
    q(pair('In traditional motor-control diagrams, what does K1 usually label?','A hagyományos motorvezérlési rajzokon mit jelöl általában a K1?'),
      pair(['A cable','A contactor or relay, its coil and its contacts','A key switch'],['Egy kábelt','Egy mágneskapcsolót vagy relét, a tekercsét és az érintkezőit','Egy kulcsos kapcsolót']),1,
      pair('All parts of one contactor share its label, wherever they appear in the diagram. Newer drawings may use Q for power contactors.','Egy mágneskapcsoló minden része ugyanazt a jelet viseli, bárhol is szerepel a rajzon. Az újabb rajzok a teljesítménykapcsolókat Q-val is jelölhetik.')),
    q(pair('You need to know where a socket’s cable runs through the walls. Which drawing do you open?','Tudnod kell, merre fut egy aljzat kábele a falban. Melyik rajzot nyitod meg?'),
      pair(['The installation plan','The circuit diagram','The motor nameplate'],['A szerelési rajzot','Az áramutas rajzot','A motor adattábláját']),0,
      pair('The plan follows the building and shows cable routes. The schematic only shows connections.','A szerelési rajz az épületet követi, és a kábelnyomvonalat mutatja. Az áramutas rajz csak a kapcsolatokat.'))
  ],
  cables:[
    n(pair('A 16 A load sits at the end of a 30 m single-phase run of 2.5 mm² copper cable (ρ = 0.0178 Ω·mm²/m). What is the voltage drop in volts?','Egy 16 A-es fogyasztó 30 m-es, 2,5 mm²-es réz egyfázisú vezeték végén van (ρ = 0,0178 Ω·mm²/m). Hány volt a feszültségesés?'),6.84,0.15,'V',
      pair('ΔU = 2 × 30 × 16 × 0.0178 ÷ 2.5 ≈ 6.8 V, about 3% of 230 V.','ΔU = 2 × 30 × 16 × 0,0178 ÷ 2,5 ≈ 6,8 V, ez a 230 V kb. 3%-a.')),
    n(pair('A 10 A lighting load at the end of 20 m of 1.5 mm² copper, single-phase. What is the voltage drop as a percentage of 230 V?','Egy 10 A-es világítási terhelés 20 m-es, 1,5 mm²-es réz egyfázisú vezeték végén. Hány százalék a feszültségesés 230 V-hoz képest?'),2.06,0.1,'%',
      pair('ΔU = 2 × 20 × 10 × 0.0178 ÷ 1.5 ≈ 4.75 V. 4.75 ÷ 230 ≈ 2.1%, inside the 3% lighting limit.','ΔU = 2 × 20 × 10 × 0,0178 ÷ 1,5 ≈ 4,75 V. 4,75 ÷ 230 ≈ 2,1%, a világítási 3%-os határon belül.')),
    q(pair('Where does a cable cool worst, so its current-carrying capacity is lowest?','Hol hűl a legrosszabbul a kábel, vagyis hol a legkisebb a terhelhetősége?'),
      pair(['Clipped to a wall','Surrounded by thermal insulation','On a tray in free air'],['Falra rögzítve','Hőszigeteléssel körülvéve','Kábeltálcán, szabad levegőn']),1,
      pair('Insulation traps heat. Design tables give much lower capacities for cables buried in it.','A hőszigetelés bent tartja a hőt. A tervezési táblázatok az ebbe ágyazott kábelekre jóval kisebb terhelhetőséget adnak.')),
    q(pair('What is the typical copper cross-section for a home socket circuit on a 16 A breaker?','Mekkora a jellemző réz keresztmetszet egy 16 A-es kismegszakítóval védett lakásbeli aljzatkörhöz?'),
      pair(['0.75 mm²','1 mm²','2.5 mm²'],['0,75 mm²','1 mm²','2,5 mm²']),2,
      pair('2.5 mm² is typical for sockets. Long runs or hot surroundings can still call for more.','Aljzatkörhöz jellemzően 2,5 mm² kell. Hosszú szakasz vagy meleg környezet ennél többet is indokolhat.')),
    n(pair('What is the resistance of one 50 m core of 1.5 mm² copper (ρ = 0.0178 Ω·mm²/m)?','Mekkora egy 50 m hosszú, 1,5 mm²-es rézér ellenállása (ρ = 0,0178 Ω·mm²/m)?'),0.593,0.02,'Ω',
      pair('R = ρ × L ÷ A = 0.0178 × 50 ÷ 1.5 ≈ 0.59 Ω. Line and neutral together are twice that.','R = ρ × L ÷ A = 0,0178 × 50 ÷ 1,5 ≈ 0,59 Ω. A fázis és a nulla együtt ennek kétszerese.'))
  ],
  protection:[
    n(pair('What is the smallest current that is guaranteed to trip a C10 breaker instantly?','Mekkora az a legkisebb áram, amely egy C10-es kismegszakítót garantáltan azonnal lekapcsol?'),100,0,'A',
      pair('C curves trip instantly between 5 and 10 × In. Guaranteed means 10 × 10 A = 100 A.','A C jelleg 5 és 10 × In között old le azonnal. A garantált érték 10 × 10 A = 100 A.')),
    q(pair('The RCD trips whenever an old kettle is switched on, but the breaker does not. What is the most likely cause?','Az ÁVK minden alkalommal leold, amikor bekapcsolnak egy régi vízforralót, a kismegszakító viszont nem. Mi a legvalószínűbb ok?'),
      pair(['The kettle draws too much current','Current leaks to earth in the kettle, for example through a damp element','The supply voltage is too high'],['A vízforraló túl nagy áramot vesz fel','A vízforralóban áram szivárog a föld felé, például egy nedves fűtőszálon át','Túl nagy a hálózati feszültség']),1,
      pair('An RCD sees only imbalance between line and neutral. Overcurrent would trip the breaker instead.','Az ÁVK csak a fázis és a nulla közötti különbséget érzékeli. Túláram esetén a kismegszakító oldana le.')),
    q(pair('What does pressing the T (test) button on an RCD check?','Mit ellenőriz az ÁVK T (teszt) gombjának megnyomása?'),
      pair(['That its trip mechanism works, using a small built-in imbalance','Its exact trip time and the earth connection','The loop impedance of the circuit'],['Hogy a kioldószerkezete működik, egy kis beépített különbözeti árammal','A pontos kioldási idejét és a földelést','Az áramkör hurokimpedanciáját']),0,
      pair('The button only proves the mechanism. Trip time needs an RCD tester, and it says nothing about the earth.','A gomb csak a szerkezet működését igazolja. A kioldási időhöz ÁVK-mérő kell, és a földelésről sem mond semmit.')),
    q(pair('Why would you choose a C curve breaker instead of B?','Miért választanál C jellegű kismegszakítót B helyett?'),
      pair(['C protects better against electric shock','The load has a high switch-on surge, such as a motor, that could trip a B breaker','C carries more current continuously'],['A C jobban véd áramütés ellen','A fogyasztó bekapcsolási áramlökése nagy, például motornál, és ez leoldaná a B-t','A C tartósan nagyobb áramot visel el']),1,
      pair('The curve only moves the instant-trip range. A higher range tolerates inrush, but needs a lower loop impedance.','A jelleg csak az azonnali kioldás tartományát tolja el. A magasabb tartomány elviseli a bekapcsolási áramot, de kisebb hurokimpedanciát igényel.')),
    q(pair('Someone on an insulating floor touches line and neutral at the same time. Does a 30 mA RCD protect them?','Szigetelő padlón álló személy egyszerre érinti meg a fázist és a nullát. Megvédi a 30 mA-es ÁVK?'),
      pair(['Yes, always','No: the current returns on neutral, so the RCD sees no imbalance','Only a type B RCD would'],['Igen, mindig','Nem: az áram a nullán tér vissza, így az ÁVK nem érzékel különbséget','Csak a B típusú ÁVK védené meg']),1,
      pair('To the RCD the person looks like any other load. That is why safe isolation still matters.','Az ÁVK számára az ember ilyenkor ugyanolyan, mint bármely fogyasztó. Ezért marad fontos a biztonságos leválasztás.'))
  ],
  earthing:[
    n(pair('A circuit is protected by a C10 breaker. What is the highest loop impedance Zs that still gives an instant trip? (230 V, simplified)','Egy áramkört C10-es kismegszakító véd. Legfeljebb mekkora lehet a Zs hurokimpedancia, hogy még azonnali kioldás legyen? (230 V, egyszerűsítve)'),2.3,0.05,'Ω',
      pair('C10 needs 10 × 10 = 100 A. Zs = 230 ÷ 100 = 2.3 Ω.','A C10-hez 10 × 10 = 100 A kell. Zs = 230 ÷ 100 = 2,3 Ω.')),
    n(pair('You measure Zs = 0.8 Ω at a socket. What is the expected earth fault current? (230 V)','Egy aljzatnál Zs = 0,8 Ω-ot mérsz. Mekkora a várható zárlati (hiba)áram? (230 V)'),287.5,4,'A',
      pair('I = 230 ÷ 0.8 ≈ 288 A, enough to trip a B16 (80 A) or C16 (160 A) instantly.','I = 230 ÷ 0,8 ≈ 288 A, ez egy B16-ot (80 A) és egy C16-ot (160 A) is azonnal lekapcsol.')),
    q(pair('A TT installation has an earth electrode resistance RA of 100 Ω and a 30 mA RCD. Is it protected?','Egy TT rendszerű berendezés földelési ellenállása RA = 100 Ω, és 30 mA-es ÁVK védi. Megfelelő a védelem?'),
      pair(['No, RA must be below 1 Ω','Only with a C curve breaker as well','Yes: RA × IΔn = 100 × 0.03 = 3 V, well under 50 V'],['Nem, RA-nak 1 Ω alatt kell lennie','Csak ha C jellegű kismegszakító is van','Igen: RA × IΔn = 100 × 0,03 = 3 V, jóval 50 V alatt']),2,
      pair('The touch voltage on exposed metal must stay at or below 50 V until the RCD trips. Electrodes still need a stable, low value in practice.','A testeken fellépő érintési feszültség az ÁVK kioldásáig legfeljebb 50 V lehet. A gyakorlatban a földelőnek így is stabil, kis értékűnek kell lennie.')),
    q(pair('What is main protective bonding (equipotential bonding) for?','Mire szolgál a fő egyenpotenciálra hozás (EPH)?'),
      pair(['Connecting incoming metal pipes and structural metal to the main earthing terminal, so no dangerous voltage appears between them','Saving copper by sharing one earth wire','Making the RCD trip faster'],['A bejövő fém csővezetékek és fém szerkezetek bekötése a fő földelősínre, hogy ne léphessen fel köztük veszélyes feszültség','Rézmegtakarítás egy közös földvezetékkel','Az ÁVK gyorsabb kioldása']),0,
      pair('Bonding keeps metal parts that a person can touch at the same time at the same potential.','Az egyenpotenciálra hozás az egyszerre érinthető fémrészeket azonos potenciálon tartja.')),
    q(pair('In which earthing systems does an earth fault usually produce enough current to trip a breaker by itself?','Mely földelési rendszerekben ad a testzárlat általában elegendő áramot ahhoz, hogy a kismegszakító magában is leoldjon?'),
      pair(['TT, because of the earth electrode','TN-S and TN-C-S, because there is a metal path back to the transformer','None of them'],['TT, a földelő miatt','TN-S és TN-C-S, mert fémes út vezet vissza a transzformátorig','Egyikben sem']),1,
      pair('A metal return path keeps Zs to an ohm or two. In TT the soil adds tens of ohms.','A fémes visszavezetés miatt a Zs egy-két ohm. TT rendszerben a talaj több tíz ohmot ad hozzá.'))
  ],
  testing:[
    q(pair('Which test voltage is used for the insulation resistance test of a 230/400 V circuit?','Mekkora mérőfeszültséggel mérjük egy 230/400 V-os áramkör szigetelési ellenállását?'),
      pair(['230 V AC','500 V DC','12 V DC'],['230 V AC','500 V DC','12 V DC']),1,
      pair('Circuits up to 500 V are tested at 500 V DC, and the result should be at least 1 MΩ.','Az 500 V-ig terjedő áramköröket 500 V DC-vel mérjük, az eredménynek legalább 1 MΩ-nak kell lennie.')),
    q(pair('What must you do before an insulation resistance test?','Mit kell tenned a szigetelésiellenállás-mérés előtt?'),
      pair(['Switch the supply on so the loads are working','Isolate the circuit and disconnect sensitive equipment such as LED drivers and electronics','Bridge out the RCD with a wire'],['Bekapcsolni a tápot, hogy a fogyasztók működjenek','Leválasztani az áramkört, és lekötni az érzékeny eszközöket, például LED-tápokat és elektronikát','Áthidalni az ÁVK-t egy vezetékkel']),1,
      pair('The test is dead, and 500 V DC can damage electronics or give a false low reading through them.','A mérés feszültségmentes állapotban történik, az 500 V DC pedig károsíthatja az elektronikát, vagy hamisan kis értéket adhat rajtuk keresztül.')),
    n(pair('A general-purpose 30 mA RCD is tested at 1 × IΔn. What is the longest trip time allowed, in milliseconds?','Egy általános célú 30 mA-es ÁVK-t 1 × IΔn árammal vizsgálunk. Legfeljebb hány ezredmásodperc lehet a kioldási idő?'),300,0,'ms',
      pair('The product standards allow up to 300 ms at 1 × IΔn and 40 ms at 5 × IΔn for a non-delayed RCD.','A termékszabványok késleltetés nélküli ÁVK-nál 1 × IΔn-nél legfeljebb 300 ms-ot, 5 × IΔn-nél 40 ms-ot engednek meg.')),
    q(pair('Which instrument is used to prove a circuit dead?','Melyik műszerrel igazoljuk a feszültségmentességet?'),
      pair(['A non-contact voltage pen','A neon screwdriver','A two-pole voltage tester (to EN 61243-3)'],['Érintés nélküli feszültségjelző toll','Glimmlámpás csavarhúzó','Kétpólusú feszültségvizsgáló (EN 61243-3 szerint)']),2,
      pair('Only a two-pole tester measures between conductors reliably. Pens and screwdrivers can miss a live conductor.','Csak a kétpólusú vizsgáló mér megbízhatóan a vezetők között. A tollak és a csavarhúzók nem mindig jeleznek.')),
    q(pair('How is the continuity of protective conductors measured?','Hogyan mérjük a védővezetők folytonosságát?'),
      pair(['With the supply off, using a low-resistance ohmmeter along the PE','With the supply on, using a voltage tester','By pressing the RCD test button'],['Kikapcsolt tápnál, kis ellenállású ohmmérővel a PE mentén','Bekapcsolt tápnál, feszültségvizsgálóval','Az ÁVK tesztgombjának megnyomásával']),0,
      pair('It is a dead test, done first, because every later test relies on a sound PE.','Ez feszültségmentes mérés, és elsőként végezzük, mert minden további mérés az ép PE-re épül.'))
  ],
  motors:[
    n(pair('A motor draws 60 A when started direct-on-line in delta. Roughly what does it draw when started in star instead?','Egy motor deltában, közvetlen indításkor 60 A-t vesz fel. Nagyjából mennyit vesz fel, ha csillagban indítjuk?'),20,1,'A',
      pair('Star-delta starting cuts the starting line current and the starting torque to about one third.','A csillag-delta indítás az indítási vonali áramot és az indítónyomatékot is nagyjából harmadára csökkenti.')),
    q(pair('Where is the overload relay’s normally closed contact wired?','Hová kötjük a hőrelé bontó érintkezőjét?'),
      pair(['In series in the coil circuit','In parallel with START','Only in the main circuit, between contactor and motor'],['Sorosan a tekercs áramkörébe','A START-tal párhuzamosan','Csak a főáramkörbe, a mágneskapcsoló és a motor közé']),0,
      pair('The relay’s heaters sit in the main circuit, but its contact (usually 95–96) breaks the coil circuit.','A hőrelé fűtőelemei a főáramkörben vannak, de az érintkezője (általában 95–96) a tekercskört bontja.')),
    q(pair('Which terminals are a contactor’s coil?','Melyik kapcsok a mágneskapcsoló tekercsének kapcsai?'),
      pair(['13 and 14','L1 and L2','A1 and A2'],['13 és 14','L1 és L2','A1 és A2']),2,
      pair('A1–A2 is the coil. 1–2, 3–4, 5–6 are the main contacts, and 13–14 is a normally open auxiliary.','Az A1–A2 a tekercs. Az 1–2, 3–4, 5–6 a főérintkezők, a 13–14 egy záró segédérintkező.')),
    q(pair('The self-holding contact is usually a normally open auxiliary. Which terminal numbers does it typically have?','Az öntartó érintkező általában egy záró segédérintkező. Jellemzően milyen kapcsokat visel?'),
      pair(['13 and 14','95 and 96','A1 and A2'],['13 és 14','95 és 96','A1 és A2']),0,
      pair('Auxiliary numbers ending in 3–4 are normally open. 95–96 is the overload relay’s normally closed contact.','A 3–4 végű segédérintkező-számok záró érintkezőt jelölnek. A 95–96 a hőrelé bontó érintkezője.')),
    q(pair('Why does a forward/reverse motor circuit need an interlock?','Miért kell reteszelés az irányváltó motorvezérlésbe?'),
      pair(['So the motor runs faster in reverse','So both contactors can never close together and short two lines','To save energy'],['Hogy hátrafelé gyorsabban forogjon a motor','Hogy a két mágneskapcsoló soha ne zárhasson egyszerre, és ne zárja rövidre két fázist','Az energiatakarékosság miatt']),1,
      pair('The reversing contactor swaps two lines. If both closed, those two lines would be shorted together.','Az irányváltó mágneskapcsoló két fázist cserél fel. Ha mindkettő zárna, a két fázis rövidre záródna.'))
  ]
};

// Which of the module's two concepts each of these questions practises.
const moreConcepts = {ac:[0,0,0,1,0],'three-phase':[0,1,1,0,0],conductors:[0,0,0,1,1],symbols:[0,1,1,1,0],cables:[1,1,0,0,1],
  protection:[0,1,1,0,1],earthing:[1,1,0,0,1],testing:[1,1,1,0,1],motors:[1,1,0,0,1]};

export { moreConcepts, moreQuestions };
