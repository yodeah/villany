import { pair } from '../data.js';

// Sources checked in December 2026 against the consolidated texts on net.jogtar.hu.
const ruleLinks = {
  vmbsz:{href:'https://net.jogtar.hu/jogszabaly?docid=A1700040.NGM',label:pair('40/2017. (XII. 4.) NGM decree with the VMBSZ (Hungarian)','40/2017. (XII. 4.) NGM rendelet és a VMBSZ')},
  otsz:{href:'https://net.jogtar.hu/jogszabaly?docid=A1400054.BM',label:pair('54/2014. (XII. 5.) BM decree, the fire code OTSZ (Hungarian)','54/2014. (XII. 5.) BM rendelet, OTSZ')},
  vet:{href:'https://net.jogtar.hu/jogszabaly?docid=a0700086.tv',label:pair('Act LXXXVI of 2007 on electricity, VET (Hungarian)','2007. évi LXXXVI. törvény a villamos energiáról (VET)')},
  mekh:{href:'https://www.mekh.hu',label:pair('MEKH, the energy and utilities regulator','MEKH, Magyar Energetikai és Közmű-szabályozási Hivatal')},
  mszt:{href:'https://www.mszt.hu',label:pair('MSZT, the Hungarian Standards Institution (sells MSZ HD 60364)','MSZT, Magyar Szabványügyi Testület (itt szerezhető be az MSZ HD 60364)')},
  rvsz:{href:'https://regszerelok.hu',label:pair('Registered Electrician System (RVSZ)','Regisztrált Villanyszerelői Rendszer (RVSZ)')},
  mee:{href:'https://www.meevet.mee.hu',label:pair('MEE VET, the registered electricians\' section of the Hungarian Electrotechnical Association','MEE VET, a Magyar Elektrotechnikai Egyesület regisztrált villanyszerelői oldala')}
};

const roles = [
  {id:'anyone',name:pair('Anyone (the user)','Bárki (a felhasználó)')},
  {id:'electrician',name:pair('Qualified electrician','Szakképzett villanyszerelő')},
  {id:'registered',name:pair('Registered electrician, with the grid operator','Regisztrált villanyszerelő, az elosztóval egyeztetve')},
  {id:'inspector',name:pair('Qualified safety inspector','Villamos biztonsági felülvizsgáló')}
];

// A simplified sorting game. The real answer always depends on the installation, contracts and the grid operator's rules.
const ruleTasks = [
  {id:'reset',role:'anyone',task:pair('Switch a tripped breaker back on after unplugging the faulty kettle','Visszakapcsolni a leoldott kismegszakítót, miután kihúztad a hibás vízforralót'),
    why:pair('Operating the installation as intended is the user\'s job. If it trips again, call an electrician.','A berendezés rendeltetésszerű kezelése a felhasználó dolga. Ha újra leold, hívj villanyszerelőt.')},
  {id:'test-button',role:'anyone',task:pair('Press the RCD test button to check that it trips','Megnyomni az FI relé tesztgombját, hogy leold-e'),
    why:pair('The test button is meant for the user. It checks the mechanism, not the trip time: that needs a tester.','A tesztgomb a felhasználónak szól. A mechanikát ellenőrzi, a kioldási időt nem: ahhoz műszer kell.')},
  {id:'circuit',role:'electrician',task:pair('Add a new socket circuit to the consumer unit','Új dugaszolóaljzat-áramkört kiépíteni az elosztótáblában'),
    why:pair('Installation and conversion need a qualified person, and the VMBSZ requires a check before the converted part goes into use.','A szereléshez és az átalakításhoz szakképzett személy kell, és a VMBSZ szerint az átalakított részt üzembe helyezés előtt ellenőrizni kell.')},
  {id:'meter',role:'registered',task:pair('Build a new metering point or raise the connected capacity','Új mérőhelyet kialakítani vagy teljesítményt bővíteni'),
    why:pair('Work at the metering point is agreed with the grid operator, who works with registered electricians (RVSZ).','A mérőhelyi munkát az elosztói engedélyessel kell egyeztetni, amely regisztrált villanyszerelőkkel dolgozik (RVSZ).')},
  {id:'seal',role:'registered',task:pair('Remove the seal on the meter cabinet','Megbontani a mérőszekrény plombáját'),
    why:pair('Seals belong to the grid operator. Seal removal is arranged through them and a registered electrician.','A plomba az elosztóé. A plombabontást rajtuk és egy regisztrált villanyszerelőn keresztül kell intézni.')},
  {id:'vbf',role:'inspector',task:pair('Carry out the periodic safety inspection (VBF) of a flat before it is let','Elvégezni egy lakás időszakos villamos biztonsági felülvizsgálatát (VBF) bérbeadás előtt'),
    why:pair('A VBF is a detailed inspection with measurements that needs a special heavy-current qualification.','A VBF méréssel járó részletes vizsgálat, amelyhez különleges erősáramú szakképesítés kell.')}
];

function gradeRules(answers) {
  const right = ruleTasks.filter(task => answers[task.id] === task.role).length;
  return {right,total:ruleTasks.length,done:right === ruleTasks.length};
}

export { gradeRules, roles, ruleLinks, ruleTasks };
