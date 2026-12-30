// Every exercise, in page order. Names and muscles were written for this site; no outside data is used.
// id | French | English | Arabic | equipment (free and gym are both shown as gym) | sessions | main muscles | other muscles | camera: height, distance, angle, tilt, forward | extra search words
const TEXT = `
squat|Squat|Squat|سكوات|body|legs|quads glutes|adductors core|.86 3.75 40 9|air squat flexion القرفصاء
bench|Développé couché|Bench press|ضغط الصدر بالبار|free|push|chest|triceps shoulders|.62 4.1 48 20|barbell بنش برس
pulldown|Tirage poitrine|Lat pulldown|سحب علوي أمامي|gym|pull|back|biceps forearms|1.12 4.9 146 10 .25|tirage vertical lat machine
legpress|Presse à cuisses|Leg press|ضغط الساقين على الجهاز|gym|legs|quads glutes|hams adductors|.72 4.4 74 12 .12|ليج برس
deadlift|Soulevé de terre|Deadlift|الرفعة الميتة|free|pull legs|glutes hams lowback|quads traps back forearms|.84 4.5 52 9|ديدليفت
pushup|Pompe|Push-up|تمرين الضغط|body|push|chest|triceps shoulders core|.3 3.75 48 7 .1|pompes press up بوش اب
bbsquat|Squat à la barre|Barbell squat|سكوات بالبار|free|legs|quads glutes|hams adductors lowback|.9 4.8 42 9 -.1|back squat القرفصاء
row|Tirage horizontal|Seated cable row|سحب أرضي بالكابل|gym|pull|back|biceps traps|.82 4.6 128 11 .3|rowing assis poulie
extension|Leg extension|Leg extension|تمديد الساقين على الجهاز|gym|legs|quads||.74 4 318 12|extension des jambes
legcurl|Leg curl assis|Seated leg curl|ثني الساقين جلوسًا|gym|legs|hams|calves|.72 4 292 3|flexion des jambes
pullup|Traction|Pull-up|العقلة|body|pull|back|biceps forearms|1.25 5.4 152 4|tractions barre fixe
press|Développé épaules assis|Seated shoulder press|ضغط الكتفين جلوسًا بالدمبل|free|push|shoulders|triceps|.92 4.1 34 8|haltères dumbbell overhead
curl|Curl biceps|Dumbbell curl|ثني العضلة ذات الرأسين بالدمبل|free|pull|biceps|forearms|.9 3.9 38 8|haltères بايسبس
pushdown|Extension triceps à la poulie|Triceps pushdown|دفع الترايسبس بالكابل|gym|push|triceps||1.08 4.8 112 8 .3|cable bar
lateral|Élévations latérales|Lateral raise|رفع جانبي بالدمبل|free|push|shoulders|traps|.9 4.1 18 8|side raise haltères
hipthrust|Hip thrust|Hip thrust|دفع الورك بالبار|free|legs|glutes|hams|.45 4.2 58 14|relevé de bassin fessier
pecdeck|Pec deck|Pec deck|جهاز الفراشة للصدر|gym|push|chest|shoulders|.96 4.4 30 9|butterfly machine fly
plank|Gainage (planche)|Plank|البلانك|body|core|core|shoulders glutes|.28 3.7 60 8 .1|planche لوح
lunge|Fente arrière|Reverse lunge|اندفاع خلفي|body|legs|quads glutes|hams adductors|.86 3.85 52 9 -.22|fentes لانجز
crunch|Crunch|Crunch|طحن البطن|body|core|core||.25 3.4 68 14|abdominaux كرانش
incline|Développé incliné à la barre|Incline bench press|ضغط مائل بالبار|free|push|chest|shoulders triceps|.78 4.4 48 12 -.1|barbell
inclinedb|Développé incliné aux haltères|Incline dumbbell press|ضغط مائل بالدمبل|free|push|chest|shoulders triceps|.78 4.2 48 12 -.1|bench
dbbench|Développé couché aux haltères|Dumbbell bench press|ضغط الصدر بالدمبل|free|push|chest|triceps shoulders|.62 4.1 48 20|
closebench|Développé couché prise serrée|Close-grip bench press|ضغط بالبار بقبضة ضيقة|free|push|triceps|chest shoulders|.62 4.1 48 20|
dbfly|Écarté couché|Dumbbell fly|تفتيح الصدر بالدمبل|free|push|chest|shoulders|.62 4 38 22|haltères
pullover|Pull-over|Pullover|بول أوفر|free|pull|back|chest triceps|.65 4.3 70 14 -.2|
chestpress|Presse pectoraux|Chest press machine|جهاز ضغط الصدر|gym|push|chest|triceps shoulders|.96 4.5 42 9|
crossover|Écarté à la poulie|Cable crossover|تفتيح الصدر بالكابل|gym|push|chest|shoulders|1.1 5.4 20 7|cable fly vis à vis
dips|Dips|Dips|الغطس على المتوازي|body|push|chest triceps|shoulders|1.12 4.8 48 6|barres parallèles ديبس
benchdips|Dips sur banc|Bench dips|الغطس على المقعد|body|push|triceps|shoulders chest|.62 3.9 62 9 .2|chaise chair
inclinepu|Pompe inclinée|Incline push-up|ضغط مائل باليدين على مقعد|body|push|chest|triceps shoulders|.55 4 66 8|pompes
declinepu|Pompe pieds surélevés|Decline push-up|ضغط مع رفع القدمين|body|push|chest|shoulders triceps|.4 4 66 8|pompes déclinée
diamond|Pompe prise serrée|Diamond push-up|ضغط بيدين متقاربتين|body|push|triceps|chest shoulders|.3 3.75 48 9 .1|pompes diamant close grip
ohp|Développé militaire|Overhead press|ضغط الكتفين بالبار|free|push|shoulders|triceps core|1.1 5 34 6|military press
shoulderm|Presse épaules|Shoulder press machine|جهاز ضغط الكتفين|gym|push|shoulders|triceps|1 4.5 34 8|
frontraise|Élévations frontales|Front raise|رفع أمامي بالدمبل|free|push|shoulders||.9 4 50 8|haltères
ohext|Extension triceps au-dessus de la tête|Overhead triceps extension|تمديد الترايسبس فوق الرأس|gym|push|triceps||1.08 4.9 68 8 -.35|poulie cable
ropepd|Extension triceps à la corde|Rope pushdown|دفع الترايسبس بالحبل|gym|push|triceps||1.08 4.7 66 8 .25|poulie cable
skull|Barre au front|Skull crusher|تمديد الترايسبس مستلقيًا|free|push|triceps||.65 4 66 14 -.15|lying extension
bbrow|Rowing à la barre|Barbell row|سحب بالبار مع انحناء|free|pull|back|traps biceps lowback|.75 4.3 58 10|bent over
dbrow|Rowing aux haltères|Dumbbell row|سحب بالدمبل مع انحناء|free|pull|back|traps biceps|.8 3.9 128 16|bent over
chinup|Traction en supination|Chin-up|العقلة بقبضة معكوسة|body|pull|back biceps|forearms|1.25 5.4 32 4|tractions
neutralpd|Tirage poitrine prise neutre|Neutral-grip pulldown|سحب علوي بقبضة محايدة|gym|pull|back|biceps forearms|1.12 4.9 140 10 .25|lat
straightarm|Tirage bras tendus|Straight-arm pulldown|سحب بذراعين مستقيمتين|gym|pull|back|triceps core|1.05 4.9 122 9 .35|poulie cable
facepull|Face pull|Face pull|سحب الحبل نحو الوجه|gym|pull|shoulders traps|back|1.05 5 128 9 .5|poulie cable corde
revpec|Pec deck inversé|Reverse pec deck|جهاز الفراشة العكسي|gym|pull|shoulders|traps back|.98 4.6 148 10 .2|arrière épaule rear delt
rearfly|Oiseau buste penché|Rear delt fly|رفرفة خلفية بالدمبل|free|pull|shoulders|traps back|.75 3.8 34 14|haltères arrière épaule
shrug|Shrug|Shrug|رفع الكتفين بالدمبل|free|pull|traps|forearms|.92 3.8 152 8|haussement épaules
uprightrow|Rowing menton|Upright row|سحب البار إلى الذقن|free|pull|shoulders traps|biceps|.9 4.1 30 8|tirage
bbcurl|Curl à la barre|Barbell curl|ثني الذراعين بالبار|free|pull|biceps|forearms|.9 4 36 8|
hammer|Curl marteau|Hammer curl|ثني المطرقة بالدمبل|free|pull|biceps forearms||.9 3.9 38 8|haltères
cablecurl|Curl à la poulie|Cable curl|ثني الذراعين بالكابل|gym|pull|biceps|forearms|1.05 4.7 62 8 .4|
preacher|Curl au pupitre|Preacher curl|ثني الذراعين على المسند|free|pull|biceps|forearms|.8 4 58 10|larry scott
goblet|Goblet squat|Goblet squat|سكوات مع حمل الدمبل أمام الصدر|free|legs|quads glutes|adductors core|.86 3.8 40 9|haltère
smith|Squat à la barre guidée|Smith machine squat|سكوات على جهاز سميث|gym|legs|quads glutes|hams|1.05 5.2 42 7|
hack|Hack squat|Hack squat|هاك سكوات|gym|legs|quads|glutes|.95 5 66 9 -.35|machine
dblunge|Fente arrière aux haltères|Dumbbell reverse lunge|اندفاع خلفي بالدمبل|free|legs|quads glutes|hams adductors|.86 3.9 52 9 -.22|fentes
bulgarian|Fente bulgare|Bulgarian split squat|سكوات بلغاري|body|legs|quads glutes|hams adductors|.8 4 58 9 -.25|fentes
wallsit|Chaise contre le mur|Wall sit|الجلوس على الحائط|body|legs|quads|glutes|.7 4 48 8|isométrique
rdl|Soulevé de terre roumain|Romanian deadlift|الرفعة الرومانية|free|legs|hams glutes|lowback forearms|.84 4.5 52 9|jambes tendues
sumo|Soulevé de terre sumo|Sumo deadlift|رفعة السومو|free|legs|glutes adductors|quads hams lowback|.84 4.6 32 9|
goodmorning|Good morning|Good morning|انحناء صباح الخير|body|legs|hams glutes|lowback|.85 3.9 118 10|flexion du buste
kbswing|Swing kettlebell|Kettlebell swing|أرجحة الكيتلبل|free|legs|glutes hams|lowback core|.85 4.1 58 8|
lyingcurl|Leg curl allongé|Lying leg curl|ثني الساقين مستلقيًا|gym|legs|hams|calves|.65 4.2 236 16|flexion des jambes
bridge|Pont fessier|Glute bridge|جسر الأرداف|body|legs|glutes|hams|.25 3.5 74 12 -.15|relevé de bassin
cablekick|Kickback fessier à la poulie|Cable kickback|ركلة خلفية بالكابل|gym|legs|glutes|hams|1.02 4.8 116 8 .2|
abduction|Abduction de hanche|Hip abduction|إبعاد الفخذين على الجهاز|gym|legs|glutes||.78 4.2 26 14|machine abducteurs
adduction|Adduction de hanche|Hip adduction|تقريب الفخذين على الجهاز|gym|legs|adductors||.78 4.2 26 14|machine adducteurs
calf|Mollets debout|Standing calf raise|رفع السمانة وقوفًا|gym|legs|calves||1 4.8 134 8 .2|extension
seatedcalf|Mollets assis|Seated calf raise|رفع السمانة جلوسًا|gym|legs|calves||.68 3.9 118 9|extension
jack|Jumping jack|Jumping jack|القفز مع فتح الذراعين والساقين|body|legs|calves shoulders|quads adductors|1 4.7 16 6|cardio جامبينغ جاك
situp|Relevé de buste|Sit-up|الجلوس من الاستلقاء|body|core|core||.38 3.6 66 12|abdominaux
legraise|Relevé de jambes|Lying leg raise|رفع الساقين مستلقيًا|body|core|core|quads|.4 4 62 14 .1|abdominaux
hangknee|Relevé de genoux suspendu|Hanging knee raise|رفع الركبتين مع التعلّق|body|core|core|forearms|1.25 5.4 32 4|barre fixe
hangleg|Relevé de jambes suspendu|Hanging leg raise|رفع الساقين مع التعلّق|body|core|core|quads forearms|1.25 5.4 52 4|barre fixe
climber|Mountain climber|Mountain climber|متسلق الجبل|body|core|core|shoulders quads|.35 3.8 62 8|cardio grimpeur
birddog|Bird dog|Bird dog|مدّ الذراع والساق المتعاكستين|body|core|core lowback|glutes shoulders|.4 4 66 10|équilibre
superman|Superman|Superman|سوبرمان|body|core|lowback|glutes hams|.2 4.1 128 20|dos
backext|Extension lombaire au banc|Back extension|تمديد أسفل الظهر على المقعد|body|core|lowback|glutes hams|.8 4.5 74 8|hyperextension
dbohp|Développé épaules debout aux haltères|Standing dumbbell press|ضغط الكتفين وقوفًا بالدمبل|free|push|shoulders|triceps core|1.1 4.8 34 6|overhead press
floorpress|Développé au sol aux haltères|Dumbbell floor press|ضغط الصدر على الأرض بالدمبل|free|push|chest|triceps shoulders|.36 3.8 52 20|floor
widepu|Pompe prise large|Wide push-up|ضغط بيدين متباعدتين|body|push|chest|shoulders triceps|.3 3.75 48 9 .1|pompes écartées
kneepu|Pompe sur les genoux|Knee push-up|ضغط على الركبتين|body|push|chest|triceps shoulders|.32 3.4 56 9 .05|pompes facile easy
pikepu|Pompe pike|Pike push-up|ضغط بايك للكتفين|body|push|shoulders|triceps chest|.48 3.9 66 8|pompes épaules
kickback|Kickback triceps|Triceps kickback|ركلة خلفية للترايسبس بالدمبل|free|push|triceps||.75 3.9 66 9 -.1|haltères extension arrière
revpushdown|Extension triceps en supination|Reverse-grip pushdown|دفع الترايسبس بقبضة معكوسة|gym|push|triceps|forearms|1.08 4.8 112 8 .3|poulie cable
underrow|Rowing à la barre en supination|Underhand barbell row|سحب بالبار بقبضة معكوسة|free|pull|back|biceps lowback|.75 4.3 58 10|bent over yates
underpd|Tirage poitrine en supination|Underhand pulldown|سحب علوي بقبضة معكوسة|gym|pull|back|biceps forearms|1.12 4.9 146 10 .25|lat machine
revcurl|Curl inversé|Reverse curl|ثني الذراعين بقبضة معكوسة|free|pull|forearms|biceps|.9 4 36 8|barre avant-bras
inclinecurl|Curl incliné aux haltères|Incline dumbbell curl|ثني البايسبس على مقعد مائل|free|pull|biceps|forearms|.72 4.1 52 10 -.1|banc
dbrdl|Soulevé de terre roumain aux haltères|Dumbbell Romanian deadlift|الرفعة الرومانية بالدمبل|free|legs|hams glutes|lowback forearms|.84 4.3 52 9|jambes tendues
snowangel|Ange inversé|Reverse snow angel|الملاك المعكوس|body|pull|back|shoulders lowback|.2 4.5 128 24 -.2|dos sans matériel
wraise|Superman avec tirage|Superman pull|سوبرمان مع سحب الذراعين|body|pull|back|shoulders lowback|.2 4.5 128 24 -.2|dos sans matériel w
sumosquat|Squat sumo|Sumo squat|سكوات سومو|body|legs|quads glutes adductors|core|.82 3.8 34 8|plié jambes écartées
bwcalf|Mollets debout sans charge|Bodyweight calf raise|رفع السمانة بوزن الجسم|body|legs|calves||.9 3.9 118 7|extension pointe des pieds
singlebridge|Pont fessier sur une jambe|Single-leg glute bridge|جسر الأرداف بساق واحدة|body|legs|glutes|hams core|.34 3.95 74 12 -.1|relevé de bassin
donkeykick|Donkey kick|Donkey kick|ركلة خلفية على أربع|body|legs|glutes|hams core|.42 3.7 66 10 -.15|fessiers quatre pattes
deadbug|Dead bug|Dead bug|الحشرة الميتة|body|core|core||.35 4.15 60 16|gainage dos au sol
revcrunch|Crunch inversé|Reverse crunch|طحن البطن العكسي|body|core|core||.32 3.5 64 13 -.05|abdominaux bas
flutter|Battements de jambes|Flutter kicks|رفرفة الساقين|body|core|core|quads|.28 3.9 62 14 .1|abdominaux ciseaux
`;
const words = (s) => s.split(' ').filter(Boolean);
export const LIST = TEXT.trim().split('\n').map((line) => {
  const [id, fr, en, ar, group, sessions, main, also, camera, extra] = line.split('|'), [y, dist, angle, high, z = 0] = camera.split(' ').map(Number);
  return { id, name: { fr, en, ar }, group: group === 'body' ? 'body' : 'gym', sessions: words(sessions), main: words(main), also: words(also), extra, view: { look: [0, y, z], dist, angle, high, floor: id === 'crossover' ? 1.75 : group === 'body' ? 1.3 : 1.55, floorZ: z } };
});
