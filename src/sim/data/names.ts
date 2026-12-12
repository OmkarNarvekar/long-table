import type { Heritage } from '../types';

// Ordinary period names. Deliberately avoids the surnames of any famous crime novel or film family.
export const FIRST: Record<Heritage, { m: string[]; f: string[] }> = {
  italian: {
    m: ['Salvatore','Tommaso','Vincenzo','Carmine','Aniello','Gaetano','Domenico','Pasquale','Raffaele','Giuseppe','Nunzio','Ettore','Rocco','Cosimo','Lorenzo','Silvio','Benedetto','Aurelio','Ignazio','Corrado','Fortunato','Calogero','Matteo','Angelo','Paolo','Emilio','Luigi','Sebastiano','Armando','Ciro'],
    f: ['Concetta','Assunta','Filomena','Carmela','Rosaria','Annunziata','Lucia','Teresa','Immacolata','Giovanna','Serafina','Agata','Nunzia','Maddalena','Elena','Rita','Clementina','Graziella','Benedetta','Vincenza'],
  },
  irish: {
    m: ['Cornelius','Declan','Eamon','Fergus','Thomas','Francis','Michael','Patrick','Jeremiah','Malachy','Dennis','Owen','Cormac','Brendan','Hugh','Martin','Timothy','Edward','Lorcan','Peter'],
    f: ['Bridget','Nora','Kathleen','Margaret','Honora','Siobhan','Mary','Eileen','Delia','Ellen','Agnes','Johanna','Maeve','Rose','Catherine'],
  },
  jewish: {
    m: ['Meyer','Abraham','Solomon','Isidore','Herschel','Nathan','Jacob','Samuel','Mordecai','Reuben','Lazar','Hyman','Benjamin','Isaac','Saul','Leon','Moses','Max','Irving','Emanuel'],
    f: ['Esther','Rivka','Sadie','Golda','Miriam','Ruth','Hannah','Leah','Fanny','Rose','Bella','Ida','Pearl','Dora','Sophie'],
  },
  black: {
    m: ['Elijah','Ezekiel','Lucius','Clarence','Raymond','Booker','Thaddeus','Isaiah','Marcus','Cyrus','Wendell','Lester','Otis','Roland','Augustus','Earl','Jerome','Virgil'],
    f: ['Hattie','Odessa','Lorraine','Bernice','Viola','Mattie','Pearl','Inez','Geneva','Ruby','Willa','Esther','Celestine','Loretta'],
  },
  puertorican: {
    m: ['Ramon','Hector','Wilfredo','Ismael','Efrain','Julio','Rafael','Angel','Felipe','Luis','Edwin','Orlando','Nestor','Ruben'],
    f: ['Carmen','Migdalia','Iris','Luz','Gladys','Nilda','Milagros','Zoraida','Aida','Lourdes','Marisol'],
  },
  chinese: {
    m: ['Wing','Kwok','Hing','Shun','Tak','Ming','Yuen','Chuen','Lun','Hok'],
    f: ['Mei','Lan','Ying','Sau','Kam','Wai','Ling','Yuk'],
  },
  russian: {
    m: ['Yakov','Arkady','Grigori','Pavel','Dmitri','Lev','Semyon','Boris','Anatoly','Viktor'],
    f: ['Anya','Raisa','Galina','Vera','Lidiya','Zoya','Tamara','Irina'],
  },
  anglo: {
    m: ['Walter','Harold','George','Arthur','Henry','Charles','Samuel','Wallace','Howard','Frederick','Leonard','Russell','Everett','Clifford','Theodore','Warren'],
    f: ['Edith','Florence','Mildred','Dorothy','Helen','Ruth','Alice','Marion','Evelyn','Louise','Irene','Grace'],
  },
};

export const LAST: Record<Heritage, string[]> = {
  italian: ['Ferrante','Abbadessa','Locascio','Scarpaci','Ingrassia','Benvenuto','Caruana','Tramonte','Viscardi','Montalbo','Ruggiano','Pizzuto','Cardella','Licata','Graziano','Faraci','Sciortino','Tedesco','Amoroso','Vitale','Spinella','Calabrese','Marchetti','Bellomo','Orlando','Natale','DeLuca','Canzoneri','Messina','Pagano','Randazzo','Seminara'],
  irish: ['Dunleavy','Coughlan','Mulvaney','Haggerty','Kinsella','Tierney','Brennan','Callahan','Fogarty','Moynihan','Shea','Gilhooley','McCaffrey','Hanratty','Kilbride','Considine','Garrity','Lonergan','Phelan','Mahony'],
  jewish: ['Feldscher','Rubinow','Gutterman','Lipsky','Silverblatt','Weisfeld','Abramowitz','Kessler','Pomerantz','Zelnick','Brodsky','Halpern','Mandelbaum','Rosenthal','Sobel','Tannenbaum'],
  black: ['Pettiford','Carrington','Mayfield','Whitlock','Spurlock','Tolliver','Ashby','Gaines','Holloway','Pruitt','Merriweather','Thornton','Battle','Coleman'],
  puertorican: ['Quiñones','Ayala','Rivera','Santiago','Figueroa','Colón','Matos','Vélez','Ortiz','Cintrón','Rosado','Pagán'],
  chinese: ['Chin','Lee','Wong','Eng','Moy','Yee','Leong','Fong','Tam','Mah'],
  russian: ['Belyakov','Zorin','Golubev','Kuznetsov','Orlov','Petrenko','Sokolov','Voronin'],
  anglo: ['Ashworth','Pendleton','Whitcombe','Harland','Crane','Thayer','Lowell','Sutter','Hale','Barlow','Prentice','Merriam','Cobb','Ware'],
};

// Nicknames the street gives, keyed by what earned them.
export const NICKS: Record<string, string[]> = {
  killer: ['the Undertaker', 'Quiet', 'the Barber', 'Sundays', 'the Priest'],
  twokills: ['Two Funerals'],
  acumen: ['the Accountant', 'Ledger', 'the Pencil'],
  presence: ['the Senator', 'the Bishop', 'Big'],
  cunning: ['the Fox', 'Whispers', 'the Weasel'],
  generous: ['the Saint', 'Christmas', 'Uncle'],
  cruel: ['the Butcher', 'Iron', 'Knuckles'],
  survivor: ['Lucky', 'the Cat', 'Nine Lives'],
  temper: ['Matches', 'Thunder', 'Mad Dog'],
  quiet: ['the Ghost', 'Mister Nobody', 'Shadow'],
};
