/* The prompts. Each score holds a comma-separated list of answers.
   Extra accepted spellings follow an "=":  Ivory Coast=cote d'ivoire
   Capitals, accents, punctuation and small typos are handled by the game.
   Scores are hand-made guesses at how rare each answer is, not player data. */
const QUESTIONS = [
  { prompt: "Name a country in Africa", answers: {
    10: "Egypt, South Africa, Nigeria, Kenya, Morocco",
    30: "Ethiopia, Ghana, Algeria, Tunisia, Tanzania, Uganda, Madagascar, Libya, Zimbabwe, Somalia, Sudan",
    60: "Senegal, Cameroon, Rwanda, Angola, Mali, Zambia, Namibia, Botswana, DR Congo=democratic republic of the congo=drc=congo kinshasa, Ivory Coast=cote d'ivoire, Mozambique, Chad, Niger, Sierra Leone, Liberia, South Sudan",
    85: "Malawi, Gabon, Togo, Benin, Burkina Faso, Guinea, Gambia, Eritrea, Burundi, Mauritania, Mauritius, Seychelles, Republic of the Congo=congo=congo brazzaville, Central African Republic=car, Cape Verde=cabo verde",
    100: "Djibouti, Lesotho, Eswatini=swaziland, Comoros, Equatorial Guinea, Guinea-Bissau, São Tomé and Príncipe=sao tome" } },
  { prompt: "Name a Pixar feature film", answers: {
    10: "Toy Story=toy story 1, Finding Nemo, Cars=cars 1, Up, Inside Out=inside out 1, The Incredibles=incredibles 1",
    30: "Coco, Ratatouille, WALL-E=walle, Monsters Inc.=monsters incorporated=monster inc, Toy Story 2, Toy Story 3, Inside Out 2, Brave, Soul",
    60: "Finding Dory, Toy Story 4, Cars 2, Incredibles 2, Luca, Turning Red, A Bug's Life=bugs life, Monsters University, Elemental",
    85: "Cars 3, Onward, Lightyear, Toy Story 5, Elio",
    100: "The Good Dinosaur, Hoppers" } },
  { prompt: "Name a chemical element", answers: {
    10: "Oxygen, Hydrogen, Gold, Carbon, Iron, Helium, Silver",
    30: "Nitrogen, Copper, Sodium, Calcium, Potassium, Neon, Zinc, Lead, Aluminium=aluminum, Magnesium, Mercury, Chlorine, Uranium, Tin, Nickel, Lithium, Platinum, Titanium",
    60: "Sulfur=sulphur, Phosphorus, Iodine, Fluorine, Silicon, Boron, Argon, Plutonium, Radium, Cobalt, Arsenic, Krypton, Xenon, Radon, Beryllium, Tungsten=wolfram, Chromium, Manganese, Bromine, Barium",
    85: "Palladium, Cadmium, Bismuth, Antimony, Selenium, Strontium, Caesium=cesium, Vanadium, Gallium, Germanium, Polonium, Einsteinium, Francium, Iridium, Osmium, Thorium, Americium, Californium, Curium, Rubidium, Zirconium, Scandium, Neptunium, Molybdenum, Neodymium, Indium, Thallium, Rhodium",
    100: "Yttrium, Niobium, Technetium, Ruthenium, Tellurium, Lanthanum, Cerium, Praseodymium, Promethium, Samarium, Europium, Gadolinium, Terbium, Dysprosium, Holmium, Erbium, Thulium, Ytterbium, Lutetium, Hafnium, Tantalum, Rhenium, Astatine, Actinium, Protactinium, Berkelium, Fermium, Mendelevium, Nobelium, Lawrencium, Rutherfordium, Dubnium, Seaborgium, Bohrium, Hassium, Meitnerium, Darmstadtium, Roentgenium, Copernicium, Nihonium, Flerovium, Moscovium, Livermorium, Tennessine, Oganesson" } },
  { prompt: "Name a city that has hosted the Summer Olympics", answers: {
    10: "London, Paris, Tokyo, Los Angeles=la, Rio de Janeiro=rio",
    30: "Beijing, Athens, Sydney, Atlanta, Barcelona",
    60: "Berlin, Rome, Moscow, Seoul, Mexico City, Munich",
    85: "Montreal, Melbourne, Stockholm, Amsterdam",
    100: "Helsinki, Antwerp, St. Louis=saint louis" } },
  { prompt: "Name a Shakespeare play", answers: {
    10: "Romeo and Juliet, Hamlet, Macbeth",
    30: "Othello, A Midsummer Night's Dream=midsummer nights dream, King Lear=lear, Julius Caesar, The Tempest, Much Ado About Nothing=much ado",
    60: "Twelfth Night, The Merchant of Venice, The Taming of the Shrew, As You Like It, Richard III=richard 3, Henry V=henry 5, Antony and Cleopatra=anthony and cleopatra",
    85: "The Winter's Tale, The Comedy of Errors, Measure for Measure, Titus Andronicus=titus, Coriolanus, Richard II=richard 2, Henry IV Part 1=henry iv=henry 4=henry iv part one=henry iv part i, Henry IV Part 2=henry iv part two=henry iv part ii, The Merry Wives of Windsor, All's Well That Ends Well, Love's Labour's Lost=loves labors lost, Henry VIII=henry 8",
    100: "Cymbeline, Pericles, Timon of Athens, Troilus and Cressida, The Two Gentlemen of Verona, King John, Henry VI Part 1=henry vi=henry 6=henry vi part one=henry vi part i, Henry VI Part 2=henry vi part two=henry vi part ii, Henry VI Part 3=henry vi part three=henry vi part iii, The Two Noble Kinsmen, Edward III=edward 3" } },
  { prompt: "Name a US president", answers: {
    10: "George Washington=washington, Abraham Lincoln=lincoln, Barack Obama=obama, Donald Trump=trump, Joe Biden=biden",
    30: "John F. Kennedy=kennedy=jfk=john kennedy, Thomas Jefferson=jefferson, George W. Bush=bush=george bush, Bill Clinton=clinton, Ronald Reagan=reagan, Richard Nixon=nixon, Franklin D. Roosevelt=roosevelt=fdr=franklin roosevelt=franklin delano roosevelt, Theodore Roosevelt=teddy roosevelt",
    60: "John Adams=adams, Jimmy Carter=carter, George H. W. Bush=george hw bush=bush senior=bush sr, Lyndon B. Johnson=johnson=lbj=lyndon johnson, Dwight D. Eisenhower=eisenhower=dwight eisenhower, Harry S. Truman=truman=harry truman, Ulysses S. Grant=grant=ulysses grant, Andrew Jackson=jackson, James Madison=madison, Woodrow Wilson=wilson, Gerald Ford=ford",
    85: "Herbert Hoover=hoover, James Monroe=monroe, John Quincy Adams=quincy adams=jqa, Andrew Johnson, William Howard Taft=taft=william taft, William McKinley=mckinley, James A. Garfield=garfield=james garfield, Calvin Coolidge=coolidge, Grover Cleveland=cleveland, James K. Polk=polk=james polk",
    100: "Martin Van Buren=van buren, William Henry Harrison=harrison, John Tyler=tyler, Zachary Taylor=taylor, Millard Fillmore=fillmore, Franklin Pierce=pierce, James Buchanan=buchanan, Rutherford B. Hayes=hayes=rutherford hayes, Chester A. Arthur=arthur=chester arthur, Benjamin Harrison, Warren G. Harding=harding=warren harding" } },
  { prompt: "Name one of the 88 official constellations", answers: {
    10: "Orion, Ursa Major=great bear=big dipper, Leo, Gemini, Scorpius=scorpio",
    30: "Ursa Minor=little bear=little dipper, Cassiopeia, Taurus, Aries, Libra, Virgo, Cancer, Pisces, Aquarius, Sagittarius, Capricornus=capricorn, Andromeda, Pegasus",
    60: "Draco, Hercules, Perseus, Cygnus, Hydra, Phoenix, Crux=southern cross, Lyra, Canis Major, Ophiuchus, Centaurus",
    85: "Aquila, Canis Minor, Cepheus, Cetus, Boötes, Auriga, Lupus, Lynx, Corona Borealis, Delphinus, Corvus, Serpens, Triangulum, Eridanus, Carina, Leo Minor, Monoceros",
    100: "Antlia, Apus, Ara, Caelum, Camelopardalis, Canes Venatici, Chamaeleon=chameleon, Circinus, Columba, Coma Berenices, Corona Australis, Crater, Dorado, Equuleus, Fornax, Grus, Horologium, Hydrus, Indus, Lacerta, Lepus, Mensa, Microscopium, Musca, Norma, Octans, Pavo, Pictor, Piscis Austrinus, Puppis, Pyxis, Reticulum, Sagitta, Sculptor, Scutum, Sextans, Telescopium, Triangulum Australe, Tucana, Vela, Volans, Vulpecula" } },
];
