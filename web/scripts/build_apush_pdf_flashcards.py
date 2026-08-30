#!/usr/bin/env python3
"""Build flashcards.json and update periods.json from resources/Apush.pdf term list.

Run: python3 scripts/build_apush_pdf_flashcards.py

Only touches src/data/flashcards.json and src/data/periods.json (overview + keyTerms).
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "src", "data")
RESOURCES = os.path.join(HERE, "..", "..", "resources")
TEXTBOOK_DIR = os.path.join(RESOURCES, "textbook_by_period")
PERIOD_TEXTBOOK = {
    1: "Period_1_1491_to_1607.txt",
    9: "Period_9_1980_to_Present.txt",
}
sys.path.insert(0, HERE)
from keyterm_defs import KEYTERM_DEFS  # noqa: E402

# ---------------------------------------------------------------------------
# Term lists by APUSH period (from resources/Apush.pdf)
# ---------------------------------------------------------------------------
PERIOD_TERMS = {
    1: [
        # Native societies & Old Worlds (College Board Period 1: 1491–1607)
        "Cahokia",
        "Great League of Peace",
        "matrilineal society",
        "maize",
        "Three Sisters farming",
        "Beringia",
        "virgin soil epidemics",
        "reconquista",
        "caravel",
        "Ninety-Five Theses",
        "Columbian Exchange",
        "conquistadores",
        "Tenochtitlán",
        "Aztec Empire",
        "Inca Empire",
        "Taino",
        "encomienda",
        "hacienda",
        "mestizos",
        "creoles",
        "repartimiento system",
        "Bartolomé de Las Casas",
        "Black Legend",
        "mission system",
        "St. Augustine",
        "Roanoke",
        "borderland",
        "Treaty of Tordesillas",
        "asiento",
        "New France",
        "New Netherland",
        "coureurs de bois",
    ],
    2: [
        "Enlightenment",
        "Great Awakening",
        "George Whitefield",
    ],
    3: [
        "French and Indian War",
        "Peace of Paris 1763",
        "Pontiac's Rebellion",
        "Proclamation of 1763",
        "virtual representation",
        "writs of assistance",
        "Sugar Act",
        "Stamp Act",
        "Stamp Act Congress",
        "Committee of Correspondence",
        "Sons of Liberty",
        "Townshend Acts",
        "Daughters of Liberty",
        "Boston Massacre",
        "Tea Act",
        "Intolerable Acts",
        "Continental Congress",
        "Battles of Lexington and Concord",
        "Continental Army",
        "Lord Dunmore's Proclamation",
        "Republican Motherhood",
        "Voting Rights in the early Republic",
        "Articles of Confederation",
        "Shays's Rebellion",
        "Constitutional Convention",
        "Ratification of the Constitution",
        "Bill of Rights",
        "George Washington's Presidency",
        "Bank of the United States",
        "Hamilton-Jefferson Bargain",
        "Impressment",
        "Jay's Treaty",
        "Whiskey Rebellion",
        "Judith Sargent Murray",
        "Women in the Republic",
        "Federalists and Democratic Republicans",
        "Hamilton's Financial Plan",
        "Washington's Farewell Address",
        "XYZ Affair",
        "Alien and Sedition Acts",
        "Virginia and Kentucky Resolutions",
        "Revolution of 1800",
        "Haitian Revolution",
        "Toussaint L'Ouverture",
        "Gabriel's Rebellion",
        "Marbury v. Madison",
    ],
    4: [
        "Louisiana Purchase",
        "Barbary Wars",
        "Embargo Act",
        "Macon's Bill #2",
        "James Madison",
        "War of 1812",
        "Nationalism",
        "War Hawks",
        "Battle of New Orleans",
        "Missouri Compromise",
        "Monroe Doctrine",
        "American System",
        "Henry Clay",
        "Panic of 1819",
        "Adams-Onis Treaty",
        "Whig Party",
        "McCulloch v. Maryland",
        "Democratic Party",
        "Cotton",
        "Eli Whitney",
        "Cotton gin",
        "Steamboat",
        "Erie Canal",
        "Railroads",
        "Telegraph",
        "Market society",
        "Porkopolis",
        "Lowell Mills",
        "Growth of Immigration",
        "Nativism",
        "Andrew Jackson",
        "Election of 1824",
        "John Quincy Adams",
        "Corrupt Bargain",
        "Election of 1828",
        "Spoils system",
        "Tariff of Abominations",
        "Nullification Crisis",
        "Force Act",
        "Indian Removal Act",
        "Cherokee Nation v. Georgia",
        "Worcester v. Georgia",
        "John C. Calhoun",
        "Nicholas Biddle",
        "Bank Veto",
        "Nat Turner's Rebellion",
        "Transcendentalists",
        "Second Great Awakening",
        "Cult of Domesticity",
        "Horace Mann",
        "Dorothea Dix",
        "Temperance",
        "Abolitionism",
        "William Lloyd Garrison",
        "The Liberator",
        "American Anti-Slavery Society",
        "Seneca Falls Convention",
        "Charles Finney",
        "American Colonization Society",
        "Uncle Tom's Cabin",
        "Frederick Douglass",
        "Manifest Destiny",
        "Tejanos",
        "Texas Revolt",
        "James K. Polk",
        "Mexican-American War",
        "Gadsden Purchase",
        "Gold rush",
        "Wilmot Proviso",
    ],
    5: [
        "Free Soil Party",
        "Compromise of 1850",
        "Fugitive Slave Law",
        "Popular Sovereignty",
        "Kansas-Nebraska Act",
        "Bleeding Kansas",
        "Know-Nothing Party",
        "Caning of Charles Sumner",
        "Dred Scott v. Sandford",
        "Abraham Lincoln",
        "Lincoln-Douglas Debates",
        "John Brown",
        "Harper's Ferry",
        "Election of 1860",
        "The contrabands",
        "Radical Republicans",
        "Emancipation Proclamation",
        "Gettysburg Address",
        "Homestead Act",
        "Transcontinental Railroad",
        "Navajo Long Walk",
        "Sea Islands Experiment",
        "10% Plan of Reconstruction",
        "Wade-Davis Bill",
        "13th Amendment",
        "Appomattox Courthouse",
        "Freedmen's Bureau",
        "O.O. Howard",
        "President Andrew Johnson",
        "Sharecropping",
        "Crop lien",
        "Presidential Reconstruction",
        "Black Codes",
        "Radical Reconstruction",
        "Civil Rights Bill of 1866",
        "Fourteenth Amendment",
        "Reconstruction Act",
        "Tenure of Office Act",
        "Fifteenth Amendment",
        "Birthright citizenship",
        "Elizabeth Cady Stanton and Susan B. Anthony",
        "Carpetbaggers",
        "Scalawags",
        "Ku Klux Klan",
        "Colfax, Louisiana",
        "Enforcement Acts",
        "President Ulysses S. Grant",
        "Horace Greeley",
        "Civil Rights Act of 1875",
        "Slaughterhouse Cases",
        "United States v. Cruikshank",
        "Election of 1876",
        "Compromise of 1877",
    ],
    6: [
        "National brands",
        "Trusts",
        "Vertical integration",
        "Horizontal integration",
        "J.P. Morgan",
        "Andrew Carnegie",
        "John D. Rockefeller",
        "Cornelius Vanderbilt",
        "Robber barons",
        "How the Other Half Lives",
        "Gilded Age",
        "Social Darwinism",
        "Labor Unions",
        "Homestead Strike",
        "Sherman Anti-Trust Act",
        "Progress and Poverty",
        "Looking Backward",
        "Bible Belt",
        "Social Gospel",
        "Chinese immigrants",
        "A Century of Dishonor",
        "Peace policy",
        "Bureau of Indian Affairs",
        "Dawes Act",
        "Elk v. Wilkins",
        "Ghost Dance",
        "Wounded Knee Massacre",
        "Tweed Ring",
        "Gold standard",
        "Interstate Commerce Commission",
        "Populism",
        "William Jennings Bryan",
        "Cross of Gold speech",
        "Dumbbell tenements",
        "Old immigrants vs. new immigrants",
        "Chinese Exclusion Act",
        "Yick Wo v. Hopkins",
        "United States v. Wong Kim Ark",
        "Chae Chan Ping v. United States",
        "Turner Frontier Thesis",
        "Imperialism",
        "Annexation of Hawaii",
        "Open Door Policy",
        "William McKinley",
        "Yellow Press",
        "Spanish-American War",
        "Teller Amendment",
        "Platt Amendment",
        "Philippine War",
        "Insular Cases",
    ],
    7: [
        "Progressive Era reforms",
        "Women's Suffrage",
        "Theodore Roosevelt",
        "William H. Taft",
        "Woodrow Wilson",
        "Conservation Movement",
        "Muckrakers",
        "The Jungle",
        "Lewis Hine",
        "Jane Addams",
        "Margaret Sanger",
        "Settlement Houses",
        "Booker T. Washington",
        "W.E.B. Du Bois",
        "Referendum, Initiative, Recall",
        "16th Amendment",
        "17th Amendment",
        "Liberal internationalism",
        "Panama Canal",
        "Roosevelt Corollary",
        "Dollar Diplomacy",
        "Moral imperialism",
        "Lusitania",
        "Zimmermann Telegram",
        "Fourteen Points",
        "Selective Service Act",
        "War Industries Board",
        "Espionage Act",
        "Sedition Act",
        "NAACP",
        "Great Migration",
        "Tulsa Race Massacre",
        "Treaty of Versailles",
        "League of Nations",
        "Red Scare",
        "Flapper",
        "Harlem Renaissance",
        "Teapot Dome scandal",
        "Sacco and Vanzetti",
        "Scopes Trial",
        "Second Ku Klux Klan",
        "Great Depression",
        "Stock market crash of 1929",
        "Bonus Army",
        "Herbert Hoover",
        "FDR",
        "Emergency Banking Act",
        "Hundred Days",
        "National Industrial Recovery Act",
        "National Recovery Administration",
        "CCC",
        "PWA",
        "TVA",
        "AAA",
        "Dust Bowl",
        "Federal Housing Administration",
        "21st Amendment",
        "FCC",
        "Securities and Exchange Commission",
        "CIO",
        "UAW",
        "Sit-down strike",
        "Huey Long",
        "Share Our Wealth Movement",
        "Father Charles Coughlin",
        "Works Progress Administration",
        "Wagner Act",
        "Social Security Act",
        "Welfare state",
        "Fireside chats",
        "Court-packing plan",
        "Eleanor Roosevelt",
        "Indian New Deal",
        "la raza",
        "Mary McLeod Bethune",
        "Fair Labor Standards Act",
        "Redlining",
        "Scottsboro case",
        "Popular Front",
        "House Un-American Activities Committee",
        "Isolationism",
        "Neutrality Acts",
        "Lend-Lease Act",
        "Pearl Harbor",
        "War Manpower Commission",
        "Office of Price Administration",
        "Four Freedoms",
        "GI Bill of Rights",
        "Bracero program",
        "Zoot suit riots",
        "Navajo code talkers",
        "Japanese internment",
        "Korematsu v. United States",
        "Double V campaign",
        "An American Dilemma",
        "Manhattan Project",
        "Potsdam Conference",
        "Yalta Conference",
        "Bretton Woods Conference",
        "United Nations",
    ],
    8: [
        "Containment",
        "Long Telegram",
        "Truman Doctrine",
        "Marshall Plan",
        "NATO",
        "NSC-68",
        "Korean War",
        "Walter Lippmann",
        "Decolonization",
        "Totalitarianism",
        "Universal Declaration of Human Rights",
        "Fair Deal",
        "Operation Dixie",
        "Taft-Hartley Act",
        "To Secure These Rights",
        "Dixiecrats",
        "McCarran-Walter Act",
        "McCarthyism",
        "Hollywood Ten",
        "HUAC",
        "Spy trials",
        "J. Edgar Hoover",
        "McCarran Internal Security Act",
        "Baby boom",
        "Suburbs",
        "Levittown",
        "Interstate Highway System",
        "Sputnik",
        "National Defense Education Act",
        "Social contract",
        "Third World",
        "Geneva Accords",
        "The Beats",
        "Counterculture",
        "Brown v. Board of Education",
        "Earl Warren",
        "Montgomery bus boycott",
        "Martin Luther King Jr.",
        "SCLC",
        "Southern Manifesto",
        "Little Rock Nine",
        "JFK",
        "Missile gap",
        "Richard Nixon",
        "Military-industrial complex",
        "Sit-ins",
        "SNCC",
        "Freedom Rides",
        "CORE",
        "Birmingham campaign",
        "March on Washington",
        "James Meredith",
        "Medgar Evers",
        "Bay of Pigs",
        "Cuban Missile Crisis",
        "Civil Rights Act of 1964",
        "Freedom Summer",
        "Fannie Lou Hamer",
        "Election of 1964",
        "Voting Rights Act of 1965",
        "War on Poverty",
        "Great Society",
        "Affirmative action",
        "Chicago Freedom Movement",
        "Malcolm X",
        "Black Power",
        "Black Panthers",
        "Stokely Carmichael",
        "SDS",
        "Port Huron Statement",
        "Gulf of Tonkin Resolution",
        "Antiwar movement",
        "Woodstock",
        "The Feminine Mystique",
        "NOW",
        "Stonewall Inn",
        "UFW",
        "American Indian Movement",
        "Silent Spring",
        "New York Times v. Sullivan",
        "Loving v. Virginia",
        "Miranda v. Arizona",
        "Engel v. Vitale",
        "Griswold v. Connecticut",
        "Roe v. Wade",
        "Tet Offensive",
        "Assassination of Martin Luther King Jr.",
        "Assassination of Robert F. Kennedy",
        "Nixon's New Federalism",
        "EPA",
        "OSHA",
        "Endangered Species Act",
        "Clean Air Act",
        "AFDC",
        "Busing",
        "Milliken v. Bradley",
        "Reverse discrimination",
        "Regents of UC v. Bakke",
        "Americans with Disabilities Act",
        "Title IX",
        "SALT",
        "Détente",
        "Vietnamization",
        "Kent State shootings",
        "My Lai Massacre",
        "Pentagon Papers",
        "War Powers Act",
        "Watergate scandal",
        "Freedom of Information Act",
        "Stagflation",
        "Deindustrialization",
        "Sun Belt",
        "Deregulation",
        "Three Mile Island",
        "Camp David Accords",
        "Iran Hostage Crisis",
        "Neoconservatives",
        "Religious Right",
        "Equal Rights Amendment",
        "Proposition 13",
        "Sagebrush Rebellion",
    ],
    9: [
        # Reagan era through present (College Board Period 9: 1980–Present)
        "Reagan Revolution",
        "Supply-side economics",
        "Reaganomics",
        "War on Drugs",
        "Vietnam Syndrome",
        "Iran-Contra affair",
        "Fall of the Berlin Wall",
        "new world order",
        "Gulf War",
        "North American Free Trade Agreement",
        "Oslo Accords",
        "globalization",
        "multiculturalism",
        "Culture Wars",
        "Defense of Marriage Act",
        "Bush v. Gore",
        "Bush Doctrine",
        "War on Terror",
        "War in Afghanistan",
        "Iraq War",
        "USA Patriot Act",
        "Guantánamo Bay",
        "Affordable Care Act",
        "Hurricane Katrina",
        "Great Recession",
        "Obergefell v. Hodges",
        "Black Lives Matter",
        "Tea Party",
        "Occupy Wall Street",
        "ISIS",
        "Paris Agreement",
        "Me Too movement",
        "Covid-19",
        "Capitol attack",
        "March for Our Lives",
    ],
}

ESSENTIAL_QUESTIONS = {
    1: [
        "What were the major patterns of Native American life in North America before Europeans arrived?",
        "How did Native American and European ideas of freedom differ on the eve of contact?",
        "What impelled European explorers to look west across the Atlantic?",
        "What happened when the peoples of the Americas came in contact with Europeans?",
        "What were the chief features of the Spanish empire in the Americas?",
        "What were the chief features of the French and Dutch empires in North America?",
    ],
    3: [
        "To what extent was the Constitution a democratic document, and in what ways did it fall short? (Reference specific examples from the text.)",
        "What arguments from the Federalists and Anti-Federalists do you think were most effective?",
        "In what ways is the Constitution a continuation of previous themes, and in what ways is it a change?",
        "What choices did the framers make, and what implications did this have for how America would govern moving forward?",
        "How did the members of the Constitutional Convention attempt to avoid tyranny?",
        "Explain the various compromises of the Constitutional Convention.",
        "What is the difference between federalism and checks and balances? Provide an example of each.",
        "How did the Bill of Rights represent continuity and/or change from the colonial era?",
        "Why was the Bill of Rights added to the Constitution?",
        "In what ways did Washington's presidency set a precedent?",
        "What were the causes for the development of the first two political parties?",
        "How did Washington handle domestic and foreign affairs?",
        "How did Adams's presidency expand the powers of the federal government?",
        "In what ways did Jefferson abandon his beliefs throughout his presidency?",
        "Evaluate the extent to which the early presidencies were a success.",
        "Explain the greater implications of Marbury v. Madison.",
        "In what ways did life for women, African Americans, and Indigenous people stay the same or change in the early republic?",
    ],
    7: [
        "In what ways did the Progressive presidents promote the expansion of American power overseas?",
        "How did the United States get involved in WWI?",
        "How did the United States mobilize resources and public opinion for the war effort?",
        "How did the war affect race relations in the United States?",
        "Why was 1919 such a significant year for the United States and the world?",
        "In what ways did WWI expand and/or limit American freedom and the concept of American citizenship?",
        "Who benefited and who suffered in the new consumer society of the 1920s?",
        "In what ways did the government promote business interests in the 1920s?",
        "Why did the protection of civil liberties gain importance in the 1920s?",
        "What were the major tension points between fundamentalism and inclusivity in the 1920s?",
        "What were the causes of the Great Depression and how effective were the government's responses by 1932?",
        "What were the major policy initiatives of the New Deal in the Hundred Days and first two years of FDR's terms?",
        "Who were the main proponents of economic justice in the 1930s and what measures did they advocate?",
        "What were the major initiatives of the Second New Deal?",
        "How did New Deal benefits apply to women and minorities?",
        "How did the popular front influence American culture in the 1930s?",
        "How did the New Deal change America's relationship to the federal government and recast the meaning of American freedom?",
        "What steps led to American participation in World War II?",
        "How did the United States mobilize economic resources and promote popular support for the war?",
        "How did American minorities face threats to their freedom at home and abroad?",
        "How did the end of the war begin to shape the postwar world?",
    ],
    8: [
        "What series of events and ideological conflicts prompted the Cold War?",
        "How did the Cold War reshape ideas of American freedom?",
        "What major domestic policy initiatives did Truman undertake?",
        "What effects did the anticommunism of the Cold War have on American politics and culture?",
        "What were the major characteristics of the affluent society in the 1950s?",
        "What were the major events of the Civil Rights movement in this period?",
        "What was the significance of the presidential election of 1960?",
        "What were the major events of the civil rights movement in the early 1960s?",
        "What were the major crises and policy initiatives of the Kennedy presidency?",
        "What were the purposes and strategies of Johnson's Great Society programs?",
        "How did the civil rights movement change in the mid-1960s?",
        "How did the Vietnam War transform American politics and culture?",
        "What were the sources and significance of the rights revolution of the late 1960s?",
        "In what ways was 1968 a climactic year for the Sixties?",
        "What were the major policies of the Nixon Administration on social and economic issues?",
        "How did Vietnam and the Watergate scandal affect popular trust in the government?",
        "In what ways did the opportunities of most Americans diminish in the 1970s?",
        "What were the roots of conservatism in the 1970s?",
        "How did the Reagan presidency affect American aims at home and abroad?",
    ],
    9: [
        "What were the major international initiatives of the Clinton administration in the aftermath of the Cold War?",
        "What forces drove the economic resurgence of the 1990s?",
        "What cultural conflicts emerged in the 1990s?",
        "How did divisive political partisanship affect the election of 2000?",
        "Why did Al Qaeda attack the United States on September 11, 2001?",
        "What were the major policy elements of the war on terror after September 11, 2001?",
        "How did the war in Iraq unfold in the wake of 9/11?",
        "How did the war on terror affect the economy and American liberties?",
        "What events eroded support for President Bush's policies during his second term?",
        "What economic practices contributed to the crisis of 2008?",
        "What kinds of change did voters hope for when they elected Barack Obama?",
        "What were the major challenges of Obama's first term?",
        "What was divisive about Donald Trump's campaign and presidency?",
        "Why did 2020 prove to be one of the most tumultuous years in American history?",
    ],
}

# Curated definitions for terms not reliably found in terms.json
CURATED = {
    "enlightenment": "An 18th-century intellectual movement emphasizing reason, science, and natural rights over traditional authority; in the colonies it fueled ideas of liberty and self-government.",
    "great awakening": "A fervent religious revival in the 1720s–1740s spread by ministers like Jonathan Edwards and George Whitefield, democratizing religion and challenging established churches.",
    "george whitefield": "English evangelical preacher whose emotional sermons during the First Great Awakening drew huge colonial crowds and bridged denominational divides.",
    "french and indian war": "The North American phase of the Seven Years' War (1754–1763) in which Britain defeated France, doubling Britain's debt and reshaping imperial relations with the colonies.",
    "peace of paris 1763": "The treaty ending the French and Indian War; France ceded Canada and lands east of the Mississippi to Britain, while Spain gave Florida to Britain.",
    "pontiacs rebellion": "A broad 1763 Native uprising against British rule west of the Appalachians, which prompted Britain to restrict colonial settlement west of the mountains.",
    "proclamation of 1763": "British decree after Pontiac's Rebellion forbidding colonial settlement west of the Appalachian Mountains, angering colonists who wanted western land.",
    "writs of assistance": "General search warrants used by British customs officials to search colonial premises for smuggled goods, widely resented as violations of property rights.",
    "sugar act": "A 1764 British law lowering the tax on molasses but strengthening enforcement, the first parliamentary tax aimed at raising revenue in the colonies.",
    "committee of correspondence": "Colonial networks (starting in Massachusetts, 1772) that shared news and coordinated resistance against British policies.",
    "sons of liberty": "Secret colonial organizations that protested British taxes through demonstrations, boycotts, and sometimes violence, notably against the Stamp Act.",
    "townshend acts": "1767 British duties on colonial imports such as glass, lead, paint, paper, and tea, which renewed colonial protests and boycotts.",
    "tea act": "1773 British law granting the East India Company a tea monopoly and lowering duties, prompting the Boston Tea Party.",
    "intolerable acts": "Britain's 1774 Coercive Acts punishing Massachusetts—closing Boston Harbor and restricting self-government—uniting colonial resistance.",
    "battles of lexington and concord": "April 1775 clashes between British troops and colonial militia that marked the outbreak of armed conflict in the American Revolution.",
    "continental army": "The unified colonial military force authorized by the Second Continental Congress in 1775, with George Washington as commander.",
    "lord dunmores proclamation": "Virginia royal governor's 1775 offer of freedom to enslaved people who joined the British cause, threatening Patriot slaveholders.",
    "shays rebellion": "1786–87 armed uprising of indebted Massachusetts farmers against state courts and taxes, exposing weaknesses of the Articles of Confederation.",
    "ratification of the constitution": "The 1787–88 debate and state votes on adopting the Constitution, pitting Federalists (strong central government) against Anti-Federalists.",
    "george washingtons presidency": "Washington's two terms (1789–1797) established precedents for a two-term limit, a cabinet, and nonpartisan executive leadership.",
    "bank of the united states": "Hamilton's proposed national bank (chartered 1791) to stabilize credit and federal finances; a major test of federal power under the Constitution.",
    "hamilton jefferson bargain": "The political deal in which Southern votes supported Hamilton's financial plan while the national capital was placed on the Potomac.",
    "impressment": "British practice of seizing sailors from American ships for naval service, a major cause of tension leading to the War of 1812.",
    "judith sargent murray": "Early American writer who argued in the 1790s that women deserved equal education and intellectual opportunity in the new republic.",
    "women in the republic": "The evolving roles of women in the early republic, including republican motherhood, limited legal rights, and early calls for greater equality.",
    "federalists and democratic republicans": "The first U.S. party system: Federalists favored strong central government and commerce; Democratic-Republicans favored agrarian interests and states' rights.",
    "hamiltons financial plan": "Alexander Hamilton's program to fund federal debt, create a national bank, and promote manufacturing through tariffs and subsidies.",
    "washingtons farewell address": "Washington's 1796 warning against permanent foreign alliances and excessive political factionalism.",
    "revolution of 1800": "Jefferson's peaceful transfer of presidential power from Federalists to Democratic-Republicans after the contested election of 1800.",
    "haitian revolution": "The 1791–1804 slave revolt that created independent Haiti, inspiring and alarming Americans debating slavery and revolution.",
    "toussaint louverture": "Leader of the Haitian Revolution who organized enslaved people against French rule before his capture and death in 1803.",
    "gabriels rebellion": "An 1800 planned slave uprising near Richmond, Virginia, led by Gabriel Prosser; its suppression tightened slave codes in the South.",
    "barbary wars": "Early U.S. naval conflicts (1801–1805, 1815) against North African states demanding tribute for Mediterranean trade.",
    "macons bill 2": "1810 law reopening trade with Britain and France and promising to restore trade restrictions against whichever nation did not respect U.S. neutrality.",
    "james madison": "Fourth U.S. president (1809–1817) who presided over the War of 1812 and later supported a stronger national government.",
    "war hawks": "Young western and southern congressmen (e.g., Henry Clay) who pushed for war against Britain in 1812 to defend American honor and expand territory.",
    "battle of new orleans": "Andrew Jackson's 1815 victory against the British after the War of 1812 had officially ended, boosting American nationalism.",
    "henry clay": "Kentucky statesman who promoted the American System, negotiated compromises over slavery, and led the Whig Party.",
    "panic of 1819": "The first major financial panic in the United States, caused by speculative land sales and bank failures, deepening sectional economic tensions.",
    "adams onis treaty": "1819 agreement in which Spain ceded Florida to the U.S. and defined the western boundary of the Louisiana Purchase.",
    "whig party": "Political party (1830s–1850s) opposing Jacksonian Democrats; favored congressional power, internal improvements, and moral reform.",
    "democratic party": "Party rooted in Jacksonian democracy, favoring expanded white male suffrage, opposition to national banks, and westward expansion.",
    "cotton gin": "Eli Whitney's 1793 invention that quickly separated cotton seeds from fiber, making short-staple cotton profitable and expanding slavery.",
    "market society": "The antebellum shift from local barter economies to cash markets, wage labor, and long-distance trade tied by canals, rails, and credit.",
    "porkopolis": "Nickname for Cincinnati, a leading meatpacking and commercial hub of the early Market Revolution.",
    "lowell mills": "Textile factories in Lowell, Massachusetts, employing young women in a planned industrial community of the 1820s–1830s.",
    "growth of immigration": "Rising numbers of immigrants (especially Irish and Germans) in the antebellum era, reshaping cities and provoking nativist reactions.",
    "corrupt bargain": "Allegation that Henry Clay's support for John Quincy Adams in the 1824 election was rewarded with the secretary of state post.",
    "tariff of abominations": "The 1828 tariff that raised duties on imports, angering Southerners who called it an attack on their agricultural economy.",
    "force act": "1833 law authorizing President Jackson to use federal troops to enforce tariff collection during the Nullification Crisis.",
    "bank veto": "Jackson's 1832 veto of the Second Bank of the United States, framing it as a tool of elite privilege.",
    "nat turners rebellion": "1831 Virginia slave revolt in which Turner and followers killed about 60 whites; led to harsher slave codes across the South.",
    "transcendentalists": "Writers and thinkers (Emerson, Thoreau) who stressed individual intuition, self-reliance, and spiritual connection to nature.",
    "the liberator": "William Lloyd Garrison's abolitionist newspaper (1831) demanding immediate emancipation without compensation to slaveholders.",
    "texas revolt": "1835–36 rebellion of Anglo-American settlers and Tejanos against Mexican rule, leading to Texas independence.",
    "james k polk": "President (1845–1849) who pursued Manifest Destiny, provoking the Mexican-American War and acquiring the Southwest.",
    "mexican american war": "1846–48 war in which the U.S. defeated Mexico and gained California and the Southwest, intensifying debates over slavery's expansion.",
    "gadsden purchase": "1853 U.S. purchase of southern Arizona and New Mexico from Mexico to facilitate a southern transcontinental railroad route.",
    "gold rush": "The 1849 California gold discovery that drew hundreds of thousands westward, accelerating settlement and economic growth.",
    "free soil party": "1848 political party opposing slavery in western territories, appealing to northern voters who wanted free land for white settlers.",
    "fugitive slave law": "Part of the Compromise of 1850 requiring Northern citizens to help return escaped enslaved people, inflaming sectional anger.",
    "kansas nebraska act": "1854 law organizing Kansas and Nebraska territories with popular sovereignty on slavery, leading to Bleeding Kansas.",
    "know nothing party": "Nativist political movement of the 1850s opposing immigration and Catholic influence in American politics.",
    "caning of charles sumner": "1856 Senate attack on abolitionist Charles Sumner by Preston Brooks after Sumner criticized pro-slavery violence in Kansas.",
    "lincoln douglas debates": "1858 Illinois Senate debates in which Lincoln and Douglas clashed over slavery in the territories and popular sovereignty.",
    "harpers ferry": "Site of John Brown's 1859 raid on a federal arsenal, intended to spark a slave uprising; Brown was captured and executed.",
    "the contrabands": "Enslaved people who escaped to Union lines during the Civil War, treated as confiscated enemy property before emancipation policies expanded.",
    "navajo long walk": "Forced 1864 relocation of Navajo people to Bosque Redondo in New Mexico; thousands died before they were allowed to return.",
    "sea islands experiment": "Early Civil War effort in coastal South Carolina and Georgia to educate and employ freed people on abandoned plantations.",
    "10 plan of reconstruction": "Lincoln's plan offering restoration to Southern states when 10% of 1860 voters swore loyalty and accepted emancipation.",
    "wade davis bill": "1864 congressional plan requiring a majority of white male Southerners to swear past loyalty before Reconstruction could begin.",
    "oo howard": "Union general who headed the Freedmen's Bureau, overseeing relief, education, and labor contracts for freed people.",
    "president andrew johnson": "Lincoln's successor whose lenient Presidential Reconstruction clashed with Radical Republicans in Congress.",
    "crop lien": "Reconstruction-era credit system in which sharecroppers pledged future crops to merchants for supplies, often trapping them in debt.",
    "presidential reconstruction": "Johnson's quick restoration of Southern states with minimal federal protection for freed people's rights.",
    "radical reconstruction": "Congressional Reconstruction (1867–1877) imposing military rule, new constitutions, and civil rights protections in the South.",
    "civil rights bill of 1866": "First major civil rights law defining citizenship and protecting freed people's rights; passed over Johnson's veto.",
    "reconstruction act": "1867 law dividing the South into military districts and requiring new state constitutions with Black male suffrage.",
    "birthright citizenship": "Principle established by the Fourteenth Amendment granting citizenship to all persons born in the United States.",
    "elizabeth cady stanton and susan b anthony": "Leading women's rights activists who organized Seneca Falls and campaigned for suffrage after the Civil War.",
    "colfax louisiana": "1873 massacre of Black Republicans in Colfax, Louisiana, by a white militia after disputed election results.",
    "horace greeley": "New York newspaper editor and 1872 presidential candidate who opposed Grant's corruption but lost decisively.",
    "slaughterhouse cases": "1873 Supreme Court rulings limiting the Fourteenth Amendment's application to state violations of rights, weakening federal protection.",
    "united states v cruikshank": "1876 case overturning convictions of white supremacists in the Colfax massacre, limiting federal civil rights enforcement.",
    "compromise of 1877": "Deal resolving the disputed 1876 election: Hayes became president and federal troops left the South, ending Reconstruction.",
    "national brands": "Mass-produced goods with recognizable labels that created national consumer markets in the late 19th century.",
    "vertical integration": "Business strategy of controlling every stage of production and distribution, as Carnegie did in steel.",
    "horizontal integration": "Consolidating control of an industry by merging competing firms at the same level of production.",
    "how the other half lives": "Jacob Riis's 1890 photojournalism exposé of urban poverty in New York tenements, spurring reform.",
    "progress and poverty": "Henry George's 1879 book arguing that land speculation caused inequality and proposing a single tax on land values.",
    "looking backward": "Edward Bellamy's 1888 utopian novel imagining an egalitarian industrial future, popular among reformers.",
    "a century of dishonor": "Helen Hunt Jackson's 1881 book documenting U.S. mistreatment of Native Americans, influencing reform efforts.",
    "peace policy": "Post–Civil War federal policy replacing military conflict with assimilation and reservation management for Native peoples.",
    "elk v wilkins": "1884 Supreme Court case denying Native Americans birthright citizenship under the Fourteenth Amendment (later reversed).",
    "ghost dance": "Native spiritual movement of the 1890s predicting the end of white domination; associated with the Lakota before Wounded Knee.",
    "tweed ring": "Corrupt political machine led by William 'Boss' Tweed that looted New York City finances in the 1860s–1870s.",
    "cross of gold speech": "William Jennings Bryan's 1896 Populist-backed address attacking the gold standard and championing farmers and debtors.",
    "dumbbell tenements": "Narrow, overcrowded urban apartment buildings shaped like dumbbells, typical of Gilded Age housing for the poor.",
    "old immigrants vs new immigrants": "Distinction between earlier (mostly northern/western European) and later (southern/eastern European) immigrant waves after 1880.",
    "united states v wong kim ark": "1898 Supreme Court ruling that birth in the U.S. grants citizenship regardless of parents' nationality.",
    "chae chan ping v united states": "1889 case upholding the exclusion of Chinese laborers, reinforcing congressional power over immigration.",
    "turner frontier thesis": "Frederick Jackson Turner's 1893 argument that American democracy was shaped by westward expansion and the frontier experience.",
    "annexation of hawaii": "1898 U.S. acquisition of Hawaii after American planters overthrew Queen Liliuokalani, securing Pacific naval bases.",
    "yellow press": "Sensationalist newspapers (Hearst, Pulitzer) that inflamed public opinion before the Spanish-American War.",
    "spanish american war": "1898 war in which the U.S. defeated Spain, gaining Puerto Rico, Guam, and influence over Cuba and the Philippines.",
    "teller amendment": "1898 congressional pledge that the U.S. would not annex Cuba after freeing it from Spain.",
    "platt amendment": "1901 provisions imposed on Cuba allowing U.S. intervention and naval bases, extending American imperial control.",
    "philippine war": "1899–1902 conflict in which Filipinos fought U.S. rule after Spain ceded the islands; thousands died before U.S. victory.",
    "insular cases": "Early 1900s Supreme Court decisions on whether constitutional rights applied fully to overseas territories.",
    "liberal internationalism": "Progressive-era belief that the U.S. should spread democracy and capitalism through diplomacy and selective intervention.",
    "moral imperialism": "Wilson's justification for U.S. intervention abroad as spreading democratic values and moral order.",
    "zimmermann telegram": "1917 German message proposing a military alliance with Mexico against the U.S., helping push America into World War I.",
    "war industries board": "WWI agency coordinating industrial production and materials for the war effort.",
    "tulsa race massacre": "1921 white mob attack on Tulsa's Black Greenwood district, destroying homes and businesses and killing hundreds.",
    "teapot dome scandal": "1920s corruption scandal in which Interior Secretary Fall secretly leased naval oil reserves to private companies.",
    "bonus army": "1932 protest by WWI veterans demanding early payment of promised bonuses; Hoover ordered the army to disperse them.",
    "national industrial recovery act": "1933 New Deal law promoting industrial codes and labor rights; later struck down by the Supreme Court.",
    "national recovery administration": "Agency administering NIRA codes regulating wages, prices, and working conditions during the early New Deal.",
    "ccc": "Civilian Conservation Corps—New Deal program employing young men in conservation and public-works projects.",
    "pwa": "Public Works Administration—New Deal agency funding large construction projects for jobs and infrastructure.",
    "tva": "Tennessee Valley Authority—regional development agency providing electricity, flood control, and jobs in the Tennessee Valley.",
    "aaa": "Agricultural Adjustment Act—New Deal program paying farmers to reduce crop production to raise prices.",
    "federal housing administration": "New Deal agency insuring home mortgages, expanding homeownership but also enabling discriminatory lending practices.",
    "fcc": "Federal Communications Commission—regulates interstate communications, created during the New Deal era.",
    "securities and exchange commission": "Agency created in 1934 to regulate stock markets and protect investors after the 1929 crash.",
    "sit down strike": "1930s labor tactic in which workers occupied factories and halted production, used successfully by the UAW.",
    "share our wealth movement": "Huey Long's plan to redistribute wealth through taxes on the rich and guaranteed incomes for families.",
    "father charles coughlin": "Radio priest who criticized bankers and later opposed the New Deal, blending populism with authoritarian rhetoric.",
    "court packing plan": "FDR's failed 1937 proposal to add Supreme Court justices after the Court struck down New Deal laws.",
    "la raza": "Spanish term for 'the people'; in the 1930s–40s used by Mexican American activists to assert cultural and political identity.",
    "redlining": "Practice of denying loans or insurance in neighborhoods deemed high-risk, often based on race, perpetuating segregation.",
    "scottsboro case": "1930s Alabama trials of nine Black teenagers falsely accused of rape, exposing Southern injustice and mobilizing civil rights advocates.",
    "war manpower commission": "WWII agency coordinating labor allocation between military and civilian needs.",
    "office of price administration": "WWII agency controlling prices and rationing consumer goods to prevent inflation during wartime mobilization.",
    "navajo code talkers": "Navajo Marines who used their language as an unbreakable code during Pacific battles in World War II.",
    "japanese internment": "Forced relocation and detention of about 120,000 Japanese Americans during WWII, mostly on the West Coast.",
    "double v campaign": "WWII slogan urging victory over fascism abroad and racial discrimination at home, promoted by the Black press.",
    "an american dilemma": "Gunnar Myrdal's 1944 study documenting systemic racism in the U.S. and arguing democracy required racial equality.",
    "potsdam conference": "1945 meeting of Allied leaders to plan postwar Europe after Germany's defeat.",
    "yalta conference": "1945 meeting where Roosevelt, Churchill, and Stalin planned the postwar division of Europe and the United Nations.",
    "bretton woods conference": "1944 international meeting establishing the IMF and World Bank to stabilize the postwar global economy.",
    "long telegram": "George Kennan's 1946 analysis arguing that the Soviet Union was expansionist and required U.S. containment.",
    "nsc 68": "1950 national security document calling for massive military buildup to counter Soviet communism globally.",
    "walter lippmann": "Influential journalist and critic of Cold War containment who warned against overextending U.S. power.",
    "operation dixie": "Post-WWII CIO campaign to organize southern workers and challenge the conservative Southern Democratic coalition.",
    "to secure these rights": "1947 Truman committee report documenting civil rights abuses and recommending federal antidiscrimination measures.",
    "dixiecrats": "Southern Democrats who bolted the 1948 Democratic Party over civil rights, running Strom Thurmond for president.",
    "spy trials": "Cold War prosecutions of alleged atomic spies (e.g., Rosenbergs) that fueled public fear of communist infiltration.",
    "mccarran internal security act": "1950 law requiring communist organizations to register and allowing detention of suspected subversives during emergencies.",
    "social contract": "1950s idea that unionized industrial workers traded steady wages and benefits for labor peace with big corporations.",
    "third world": "Cold War term for newly independent, often nonaligned nations in Asia, Africa, and Latin America contested by superpowers.",
    "geneva accords": "1954 agreement ending French colonial rule in Vietnam and temporarily dividing the country at the 17th parallel.",
    "the beats": "1950s writers (Kerouac, Ginsberg) who rejected materialism and conventional morality, influencing later counterculture.",
    "southern manifesto": "1956 congressional statement by Southern politicians opposing Brown v. Board and pledging to resist desegregation.",
    "missile gap": "1960 campaign claim that the Soviet Union had more nuclear missiles than the U.S., used against Nixon.",
    "military industrial complex": "Eisenhower's warning about the dangerous alliance between defense contractors, the military, and Congress.",
    "birmingham campaign": "1963 civil rights protests in Birmingham, Alabama, where police violence and King's arrest drew national attention.",
    "fannie lou hamer": "Mississippi civil rights leader who challenged the segregated Democratic Party at the 1964 convention.",
    "chicago freedom movement": "1966 campaign against northern urban segregation led by Martin Luther King Jr. in Chicago.",
    "port huron statement": "1962 SDS manifesto calling for participatory democracy and criticizing Cold War militarism and racial inequality.",
    "the feminine mystique": "Betty Friedan's 1963 book challenging the idea that women should find fulfillment only in domestic roles.",
    "ufw": "United Farm Workers—union led by Cesar Chavez organizing Latino agricultural laborers in California.",
    "nixons new federalism": "Nixon's policy of returning power and funding to state and local governments through block grants.",
    "reverse discrimination": "Claim that affirmative action unfairly harmed white applicants, central to debates over Bakke and later cases.",
    "regents of uc v bakke": "1978 Supreme Court case allowing race as one factor in admissions while rejecting fixed racial quotas.",
    "vietnamization": "Nixon's strategy of withdrawing U.S. troops while training South Vietnamese forces to fight the war.",
    "kent state shootings": "1970 killing of four student protesters by Ohio National Guard during demonstrations against the Vietnam War.",
    "my lai massacre": "1968 killing of Vietnamese civilians by U.S. soldiers, exposed in 1969 and deepening antiwar sentiment.",
    "stagflation": "1970s combination of stagnant economic growth and high inflation that challenged traditional economic policy.",
    "deindustrialization": "Decline of manufacturing jobs in the Northeast and Midwest as factories closed or moved overseas.",
    "sun belt": "Rapidly growing southern and western states that gained population, industry, and political influence after WWII.",
    "proposition 13": "1978 California ballot measure sharply limiting property taxes, sparking a nationwide tax revolt movement.",
    "sagebrush rebellion": "Western movement demanding states' control over federal lands and resources in the 1970s–80s.",
    "reagan revolution": "Reagan's 1980s agenda of tax cuts, deregulation, military buildup, and conservative cultural politics.",
    "supply side economics": "Theory that cutting taxes on businesses and the wealthy stimulates investment and economic growth.",
    "reaganomics": "Reagan's economic policies combining tax cuts, reduced domestic spending, and increased defense spending.",
    "vietnam syndrome": "Public reluctance to commit U.S. forces overseas after the trauma of the Vietnam War.",
    "coureurs de bois": "French fur traders and explorers who traveled deep into North America seeking pelts, extending New France's reach.",
    "fall of the berlin wall": "The November 1989 opening of the Berlin Wall, symbolizing the end of the Cold War and Soviet control in eastern Europe.",
    "north american free trade agreement": "1993 trade agreement with Canada and Mexico eliminating most tariffs, deepening economic integration and sparking debate over jobs.",
    "affordable care act": "2010 health reform law expanding insurance coverage through subsidies, mandates, and Medicaid expansion (often called Obamacare).",
    "war on terror": "George W. Bush's global campaign against Islamist terrorist networks launched after the September 11, 2001 attacks.",
    "war in afghanistan": "U.S.-led war begun in 2001 to dismantle al-Qaeda and remove the Taliban from power in Afghanistan.",
    "capitol attack": "January 6, 2021 assault on the U.S. Capitol by pro-Trump protesters attempting to block certification of the 2020 election.",
    "ninety five theses": "Martin Luther's 1517 list of grievances against the Catholic Church, sparking the Protestant Reformation and indirectly fueling European exploration.",
    "hacienda": "Large-scale agricultural estate in the Spanish empire worked by Native laborers.",
    "iraq war": "2003 U.S.-led invasion removing Saddam Hussein from power; sparked prolonged conflict and debate over U.S. unilateralism.",
    "occupy wall street": "2011 grassroots movement protesting economic inequality and Wall Street's role in the Great Recession.",
    "isis": "Islamist insurgency that seized territory in Iraq and Syria after 2014, prompting U.S. military intervention.",
    "me too movement": "Movement against sexual harassment and assault, viral in 2017 after widespread sharing of survivor stories.",
    "guantanamo bay": "U.S. naval base in Cuba used from 2002 to detain suspected terrorists outside the normal U.S. legal system.",
    "iran contra affair": "Reagan-era scandal in which arms were sold to Iran and profits funded Nicaraguan Contras in violation of congressional bans.",
}

# Additional curated definitions for Apush.pdf terms not in glossary
EXTRA_CURATED = {
    "shays rebellion": "1786–87 armed uprising of indebted Massachusetts farmers against state courts and taxes, exposing weaknesses of the Articles of Confederation.",
    "shayss rebellion": "1786–87 armed uprising of indebted Massachusetts farmers against state courts and taxes, exposing weaknesses of the Articles of Confederation.",
    "hamilton jefferson bargain": "Political deal in which Southern votes backed Hamilton's financial plan while the national capital was placed on the Potomac River.",
    "adams onis treaty": "1819 agreement in which Spain ceded Florida to the U.S. and set the western boundary of the Louisiana Purchase.",
    "mcculloch v maryland": "1819 Supreme Court case upholding Congress's power to charter the Bank of the United States and limiting state taxation of federal institutions.",
    "eli whitney": "Inventor whose cotton gin (1793) made short-staple cotton profitable and whose interchangeable-parts manufacturing methods influenced industry.",
    "railroads": "Transport networks that revolutionized commerce by linking regions, lowering shipping costs, and spurring industrial and western growth.",
    "telegraph": "Communication technology (1840s) that transmitted messages instantly over wires, coordinating markets and news nationwide.",
    "nativism": "Hostility toward immigrants and foreign influences, especially strong against Irish Catholics and later southern/eastern Europeans.",
    "andrew jackson": "Seventh president (1829–1837) who expanded white male democracy, destroyed the Second Bank, and forcibly removed Native nations.",
    "john quincy adams": "Sixth president (1825–1829) who promoted internal improvements and served in the House after his presidency opposing slavery.",
    "cherokee nation v georgia": "1831 case in which the Court ruled it could not hear Cherokee claims against Georgia; Jackson refused to enforce Native rights.",
    "worcester v georgia": "1832 ruling that Georgia could not extend its laws over Cherokee territory; Jackson famously refused to enforce it.",
    "john c calhoun": "South Carolina senator who championed states' rights, nullification, and pro-slavery ideology as a leading southern spokesman.",
    "nicholas biddle": "President of the Second Bank of the United States whose clash with Jackson defined the Bank War.",
    "horace mann": "Massachusetts education reformer who promoted free public schools and standardized teacher training in the 1830s–1840s.",
    "temperance": "Reform movement urging reduced alcohol consumption or total prohibition, linked to the Second Great Awakening.",
    "william lloyd garrison": "Radical abolitionist who founded The Liberator and demanded immediate emancipation without compensation.",
    "frederick douglass": "Formerly enslaved abolitionist, writer, and orator who became the most prominent Black leader of the antebellum era.",
    "popular sovereignty": "Doctrine that settlers in a territory should vote on whether to permit slavery, promoted in the Kansas-Nebraska Act.",
    "abraham lincoln": "16th president who preserved the Union, issued the Emancipation Proclamation, and guided the nation through the Civil War.",
    "gettysburg address": "Lincoln's 1863 speech redefining the war as a struggle for equality and national unity at the site of a pivotal battle.",
    "homestead act": "1862 law granting 160 acres of western land to settlers who improved it, encouraging western migration.",
    "wade davis bill": "1864 congressional Reconstruction plan requiring a majority of white Southerners to swear past loyalty before readmission.",
    "13th amendment": "1865 constitutional amendment abolishing slavery throughout the United States.",
    "sharecropping": "Post–Civil War labor system in which freed families farmed land for a share of the crop, often trapped in debt.",
    "14th amendment": "1868 amendment guaranteeing birthright citizenship and equal protection under the law.",
    "fourteenth amendment": "1868 amendment guaranteeing birthright citizenship and equal protection under the law.",
    "15th amendment": "1870 amendment prohibiting denial of voting rights based on race, color, or previous condition of servitude.",
    "fifteenth amendment": "1870 amendment prohibiting denial of voting rights based on race, color, or previous condition of servitude.",
    "scalawags": "Southern white Republicans during Reconstruction, often portrayed by opponents as traitors to their region.",
    "president ulysses s grant": "Union general and president (1869–1877) whose administration faced Reconstruction challenges and corruption scandals.",
    "oo howard": "Union general who headed the Freedmen's Bureau, overseeing relief, education, and labor contracts for freed people.",
    "o o howard": "Union general who headed the Freedmen's Bureau, overseeing relief, education, and labor contracts for freed people.",
    "jp morgan": "Powerful financier who reorganized railroads and steel companies and bailed out the government during financial crises.",
    "j p morgan": "Powerful financier who reorganized railroads and steel companies and bailed out the government during financial crises.",
    "andrew carnegie": "Steel magnate who built a vertical integrated empire and later promoted philanthropy after selling U.S. Steel.",
    "john d rockefeller": "Oil tycoon who founded Standard Oil and pioneered horizontal integration in the petroleum industry.",
    "cornelius vanderbilt": "Shipping and railroad entrepreneur who built a vast transportation network linking eastern markets.",
    "homestead strike": "1892 violent clash at Carnegie's Homestead steel plant between workers and Pinkerton guards over wages and union rights.",
    "sherman anti trust act": "1890 federal law outlawing monopolistic practices that restrain trade; initially used more against labor than corporations.",
    "bible belt": "Region in the South and lower Midwest known for evangelical Protestantism and conservative social values.",
    "social gospel": "Late-19th-century Protestant movement applying Christian ethics to social problems like poverty and labor exploitation.",
    "chinese immigrants": "Laborers who built western railroads and faced intense discrimination culminating in the Chinese Exclusion Act.",
    "bureau of indian affairs": "Federal agency administering Native American affairs, including reservations and assimilation policies.",
    "interstate commerce commission": "1887 regulatory body created to oversee railroad rates and practices, the first federal business regulator.",
    "populism": "Late-19th-century movement of farmers and workers demanding economic reform, government regulation, and currency inflation.",
    "william jennings bryan": "Populist-backed orator and three-time presidential candidate famous for the Cross of Gold speech against the gold standard.",
    "yick wo v hopkins": "1886 Supreme Court case holding that unequal application of laws violates equal protection, protecting Chinese laundry owners.",
    "william mckinley": "President (1897–1901) who presided over the Spanish-American War and high tariffs before his assassination.",
    "progressive era reforms": "Early-20th-century reforms targeting corruption, monopolies, workplace safety, and democratic participation.",
    "womens suffrage": "Movement culminating in the 19th Amendment securing women's right to vote after decades of activism.",
    "theodore roosevelt": "Progressive president (1901–1909) known for trust-busting, conservation, and an assertive foreign policy.",
    "william h taft": "President (1909–1913) who continued Progressive regulation but split with Roosevelt over tariff and trust policies.",
    "woodrow wilson": "President (1913–1921) who promoted New Freedom reforms and led the U.S. through World War I.",
    "conservation movement": "Effort to protect natural resources through national parks, forest management, and regulated use of land and water.",
    "the jungle": "Upton Sinclair's 1906 novel exposing meatpacking conditions that spurred the Pure Food and Drug Act.",
    "lewis hine": "Photographer who documented child labor and working conditions to support Progressive reform campaigns.",
    "jane addams": "Founder of Hull House settlement and leading Progressive advocate for immigrants, peace, and social welfare.",
    "margaret sanger": "Birth-control activist who challenged laws restricting contraception and founded organizations that became Planned Parenthood.",
    "settlement houses": "Community centers in poor urban neighborhoods offering education, childcare, and social services, e.g., Hull House.",
    "web du bois": "Black intellectual who co-founded the NAACP and argued for full civil rights and higher education for African Americans.",
    "16th amendment": "1913 amendment authorizing a federal income tax, shifting government revenue from tariffs to direct taxation.",
    "lusitania": "British liner sunk by a German U-boat in 1915, killing Americans and intensifying U.S. anger toward Germany.",
    "fourteen points": "Wilson's 1918 peace program proposing open diplomacy, free trade, self-determination, and a League of Nations.",
    "naacp": "National Association for the Advancement of Colored People, founded in 1909 to fight racial discrimination through legal and political action.",
    "flapper": "1920s symbol of young women who embraced new fashions, social freedom, and consumer culture.",
    "sacco and vanzetti": "Italian immigrant anarchists executed in 1927 despite disputed evidence, seen by many as victims of nativist hysteria.",
    "stock market crash of 1929": "Collapse of stock prices in October 1929 that triggered bank failures and the Great Depression.",
    "herbert hoover": "President (1929–1933) whose belief in voluntary relief failed to halt the Depression's deepening crisis.",
    "fdr": "Franklin D. Roosevelt, president (1933–1945) whose New Deal programs combated the Depression and mobilized WWII.",
    "emergency banking act": "1933 law reopening banks under federal supervision and ending the banking crisis of the Depression's early days.",
    "hundred days": "FDR's first months in office (1933) marked by a flood of New Deal legislation addressing banking, jobs, and agriculture.",
    "21st amendment": "1933 amendment repealing Prohibition and restoring legal manufacture and sale of alcoholic beverages.",
    "cio": "Congress of Industrial Organizations, federation of industrial unions organizing mass-production workers in the 1930s.",
    "uaw": "United Auto Workers, CIO union that used sit-down strikes to win recognition from major automakers.",
    "sit down strike": "Labor tactic of occupying a workplace and halting production, used successfully by industrial unions in the 1930s.",
    "huey long": "Louisiana populist who proposed Share Our Wealth and challenged FDR from the left before his assassination in 1935.",
    "wagner act": "1935 law protecting workers' right to unionize and establishing the National Labor Relations Board.",
    "welfare state": "System of government programs providing economic security through pensions, unemployment insurance, and assistance.",
    "fireside chats": "FDR's radio addresses explaining New Deal policies directly to the public in plain language.",
    "court packing plan": "FDR's failed 1937 proposal to expand the Supreme Court after it struck down New Deal legislation.",
    "eleanor roosevelt": "First Lady who championed civil rights, women's roles, and New Deal relief programs as FDR's public advocate.",
    "mary mcleod bethune": "Educator and New Deal adviser who led the National Youth Administration's efforts for Black youth.",
    "fair labor standards act": "1938 law establishing a federal minimum wage, maximum hours, and restrictions on child labor.",
    "house un american activities committee": "Congressional committee investigating alleged communist influence in government and culture from the 1930s–1950s.",
    "neutrality acts": "1930s laws restricting U.S. arms sales and loans to nations at war, reflecting isolationist sentiment.",
    "lend lease act": "1941 law authorizing the U.S. to supply Allied nations with war materials, ending cash-and-carry limitations.",
    "zoot suit riots": "1943 attacks by white servicemen on Mexican American youths in Los Angeles during wartime tensions.",
    "united nations": "International organization founded in 1945 to promote peace, security, and cooperation among nations.",
    "nsc 68": "1950 national security document calling for a major military buildup to counter Soviet global expansion.",
    "decolonization": "Post-WWII wave of independence movements in Asia and Africa as European empires collapsed.",
    "taft hartley act": "1947 law restricting union power by banning closed shops and allowing states to pass right-to-work laws.",
    "hollywood ten": "Film writers and directors blacklisted and jailed for refusing to testify before HUAC about communist ties.",
    "huac": "House Un-American Activities Committee that investigated alleged communist subversion in government and entertainment.",
    "j edgar hoover": "Long-serving FBI director who expanded federal surveillance and anticommunist investigations.",
    "baby boom": "Sharp rise in U.S. birth rates from the late 1940s through the 1960s, reshaping families and consumer markets.",
    "suburbs": "Postwar residential communities outside cities, expanded by highways, mortgages, and white middle-class migration.",
    "sputnik": "1957 Soviet satellite whose launch shocked Americans and spurred investment in science and education.",
    "counterculture": "1960s youth movement rejecting mainstream values through new music, lifestyles, and political protest.",
    "earl warren": "Chief Justice (1953–1969) whose Court expanded civil rights, criminal defendants' rights, and federal power.",
    "martin luther king jr": "Civil rights leader who advocated nonviolent protest and delivered the 'I Have a Dream' speech at the 1963 March on Washington.",
    "sclc": "Southern Christian Leadership Conference, civil rights organization co-founded by MLK to coordinate nonviolent protest.",
    "jfk": "John F. Kennedy, president (1961–1963) who promised a New Frontier and faced Cold War crises including Cuba.",
    "richard nixon": "President (1969–1974) who opened relations with China, ended Vietnam involvement, and resigned over Watergate.",
    "sncc": "Student Nonviolent Coordinating Committee, youth-led civil rights group organizing sit-ins and voter registration.",
    "core": "Congress of Racial Equality, interracial organization pioneering nonviolent direct action against segregation.",
    "march on washington": "1963 mass demonstration where MLK called for jobs and freedom, culminating in the 'I Have a Dream' speech.",
    "james meredith": "Black Air Force veteran whose enrollment at the University of Mississippi in 1962 required federal intervention.",
    "medgar evers": "Mississippi NAACP leader assassinated in 1963 for organizing voter registration and civil rights activism.",
    "bay of pigs": "Failed 1961 CIA-backed invasion of Cuba intended to overthrow Fidel Castro's communist government.",
    "cuban missile crisis": "1962 confrontation over Soviet nuclear missiles in Cuba that brought the U.S. and USSR closest to nuclear war.",
    "freedom summer": "1964 campaign registering Black voters in Mississippi amid violence, including the murder of three activists.",
    "malcolm x": "Nation of Islam leader who later advocated Black self-defense and racial pride before his 1965 assassination.",
    "black panthers": "Black Power organization founded in 1966 advocating armed self-defense and community programs.",
    "stokely carmichael": "SNCC leader who popularized the slogan 'Black Power' and shifted toward militant separatism.",
    "sds": "Students for a Democratic Society, New Left group whose Port Huron Statement called for participatory democracy.",
    "gulf of tonkin resolution": "1964 congressional authorization giving President Johnson broad power to wage war in Vietnam.",
    "antiwar movement": "Coalition of students, veterans, and activists protesting U.S. involvement in the Vietnam War.",
    "woodstock": "1969 music festival symbolizing the counterculture's ideals of peace, music, and youth rebellion.",
    "now": "National Organization for Women, founded in 1966 to pursue legal and political equality for women.",
    "american indian movement": "Native activist organization (founded 1968) demanding treaty rights, sovereignty, and cultural preservation.",
    "silent spring": "Rachel Carson's 1962 book documenting pesticide dangers and launching the modern environmental movement.",
    "new york times v sullivan": "1964 Supreme Court ruling protecting press freedom by limiting libel suits by public officials.",
    "loving v virginia": "1967 case striking down state laws banning interracial marriage.",
    "miranda v arizona": "1966 ruling requiring police to inform suspects of their rights before interrogation.",
    "engel v vitale": "1962 case banning state-sponsored prayer in public schools.",
    "griswold v connecticut": "1965 case establishing a constitutional right to privacy, basis for later reproductive rights rulings.",
    "roe v wade": "1973 decision legalizing abortion nationwide based on privacy rights (overturned in 2022).",
    "assassination of martin luther king jr": "King's 1968 murder in Memphis during a sanitation workers' strike, sparking riots and grief nationwide.",
    "assassination of robert f kennedy": "1968 killing of the presidential candidate moments after winning the California Democratic primary.",
    "epa": "Environmental Protection Agency, created in 1970 to enforce pollution controls and environmental standards.",
    "osha": "Occupational Safety and Health Administration, federal agency regulating workplace safety.",
    "endangered species act": "1973 law protecting threatened plants and animals and their habitats from extinction.",
    "clean air act": "Federal law regulating air pollution and setting emissions standards, expanded in 1970 and later decades.",
    "afdc": "Aid to Families with Dependent Children, federal welfare program replaced by block grants in the 1990s.",
    "busing": "Transporting students across district lines to achieve racial balance in schools, a contested desegregation tool.",
    "milliken v bradley": "1974 ruling limiting cross-district busing for desegregation when districts did not cause segregation.",
    "americans with disabilities act": "1990 law banning discrimination against people with disabilities in jobs and public accommodations.",
    "salt": "Strategic Arms Limitation Talks between the U.S. and USSR to cap nuclear weapons during détente.",
    "war powers act": "1973 law requiring presidential notification and congressional approval for extended military deployments.",
    "deregulation": "Policy of reducing government rules on industries such as airlines, trucking, and telecommunications.",
    "three mile island": "1979 Pennsylvania nuclear accident that heightened public fear of nuclear power.",
    "camp david accords": "1978 peace agreement brokered by Carter between Israel and Egypt.",
    "iran hostage crisis": "1979–81 seizure of U.S. embassy staff in Tehran, dominating Carter's presidency and ending with Reagan's inauguration.",
    "neoconservatives": "Former liberals who embraced hawkish foreign policy and skepticism of Great Society social programs.",
}

CURATED.update(EXTRA_CURATED)


def norm(s):
    s = str(s or "").lower().strip()
    s = re.sub(r"'s\b", "s", s)
    s = re.sub(r"’s\b", "s", s)
    for ch in ("'", "’", "`", "´"):
        s = s.replace(ch, "")
    # strip accents for matching (Guantánamo -> guantanamo)
    s = s.replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n")
    s = re.sub(r"[^\w\s]", " ", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def is_allcaps_header(line):
    s = line.strip()
    if len(s) < 5 or len(s) > 70:
        return False
    letters = [c for c in s if c.isalpha()]
    if len(letters) < 5:
        return False
    upper = sum(1 for c in letters if c.isupper())
    return upper / len(letters) >= 0.8


def parse_textbook_glossary(path):
    """Parse Give Me Liberty glossary blocks (allows commas in term names)."""
    with open(path, encoding="utf-8") as f:
        lines = f.read().split("\n")
    out = []
    i, N = 0, len(lines)
    while i < N:
        if lines[i].strip() == "Glossary":
            i += 1
            while i < N:
                while i < N and not lines[i].strip():
                    i += 1
                if i >= N:
                    break
                cur = lines[i].strip()
                if cur == "Glossary":
                    break
                if is_allcaps_header(cur):
                    i += 1
                    break
                term = cur
                i += 1
                deflines = []
                while i < N and lines[i].strip() and lines[i].strip() != "Glossary" and not is_allcaps_header(lines[i]):
                    deflines.append(lines[i].strip())
                    i += 1
                definition = re.sub(r"\s+", " ", " ".join(deflines)).strip()
                if term and definition and len(term) <= 80:
                    out.append((term, definition))
        else:
            i += 1
    return out


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", norm(s)).strip("-")[:50] or "term"


def clean_definition(defn):
    if not defn:
        return defn
    defn = defn.strip()
    if len(defn) > 400:
        parts = re.split(r"(?<=[.!?])\s+(?=[A-Z])", defn)
        defn = parts[0]
    return defn


def load_textbook_lookup():
    lookup = {}
    for period, fname in PERIOD_TEXTBOOK.items():
        path = os.path.join(TEXTBOOK_DIR, fname)
        if not os.path.exists(path):
            continue
        for term, defn in parse_textbook_glossary(path):
            d = clean_definition(defn)
            lookup[norm(term)] = d
            if "," in term:
                parts = [p.strip() for p in term.split(",", 1)]
                if len(parts) == 2:
                    lookup[norm(parts[0])] = d
                    lookup[norm(parts[1])] = d
                    lookup[norm(f"{parts[1]} {parts[0]}")] = d
    return lookup


def load_term_lookup():
    lookup = {}
    # Curated headline definitions from keyterm_defs.py
    for period_terms in KEYTERM_DEFS.values():
        for term, defn in period_terms:
            lookup[norm(term)] = clean_definition(defn)
            for seg in term.split("/"):
                lookup[norm(seg.strip())] = clean_definition(defn)

    path = os.path.join(DATA, "terms.json")
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            for t in json.load(f):
                n = norm(t["term"])
                d = clean_definition(t["definition"])
                lookup[n] = d
                for seg in str(t["term"]).split("/"):
                    lookup[norm(seg.strip())] = d

    # Textbook glossaries for Period 1 and 9 (highest-quality defs for those units)
    lookup.update(load_textbook_lookup())
    return lookup


def resolve_definition(term, lookup):
    n = norm(term)
    if n in CURATED:
        return CURATED[n]

    candidates = [n]
    for seg in str(term).split("/"):
        candidates.append(norm(seg.strip()))

    for c in candidates:
        if c in lookup:
            return lookup[c]
        if c in CURATED:
            return CURATED[c]

    best = None
    best_score = 0
    pool = list(lookup.items()) + list(CURATED.items())

    for key, val in pool:
        if not key:
            continue
        for c in candidates:
            if not c:
                continue
            if c == key:
                return val
            # substring match when the shorter string is substantial
            shorter, longer = (c, key) if len(c) <= len(key) else (key, c)
            if len(shorter) >= 5 and shorter in longer:
                score = len(shorter) / len(longer)
                if score > best_score:
                    best_score = score
                    best = val
            # token overlap
            ct, kt = set(c.split()), set(key.split())
            if not ct or not kt:
                continue
            overlap = len(ct & kt)
            score = overlap / max(len(ct), len(kt))
            if overlap >= 2 and score >= 0.5 and score > best_score:
                best_score = score
                best = val

    if best:
        return best
    return f"Key APUSH term for Period study. Review your class materials and textbook for the full definition of {term}."


def build_flashcards():
    lookup = load_term_lookup()
    cards = []
    for period, terms in sorted(PERIOD_TERMS.items()):
        for i, term in enumerate(terms, 1):
            cards.append({
                "id": f"p{period}-{slug(term)}",
                "period": period,
                "front": term,
                "back": resolve_definition(term, lookup),
                "source": "Apush.pdf",
            })
    return cards


def update_periods():
    path = os.path.join(DATA, "periods.json")
    with open(path, encoding="utf-8") as f:
        data = json.load(f)

    for p in data["periods"]:
        num = p["num"]
        if num in PERIOD_TERMS:
            p["keyTerms"] = list(PERIOD_TERMS[num])

        if num in ESSENTIAL_QUESTIONS:
            overview = [
                para for para in p["overview"]
                if not para.startswith("Essential questions to consider:")
                and not para.startswith("• ")
            ]
            overview.append(
                "Essential questions to consider: Use these prompts to review the big ideas for this period."
            )
            for q in ESSENTIAL_QUESTIONS[num]:
                overview.append(f"• {q}")
            p["overview"] = overview

    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"updated periods.json")


def main():
    cards = build_flashcards()
    out = os.path.join(DATA, "flashcards.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(cards, f, ensure_ascii=False, indent=2)
    print(f"wrote flashcards.json ({len(cards)} cards)")
    from collections import Counter
    c = Counter(card["period"] for card in cards)
    print("by period:", dict(c))
    update_periods()


if __name__ == "__main__":
    main()
