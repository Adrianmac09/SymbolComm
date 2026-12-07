export const CATEGORY_IDS = [
  "needs",
  "people",
  "actions",
  "emotions",
  "objects",
  "food",
  "places",
  "social",
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export type SymbolSource = "mulberry" | "original" | "custom";

export type StarterSymbol = {
  id: string;
  file: string;
  source: SymbolSource;
  category: CategoryId;
  core: boolean;
  en: string;
  es: string;
};

export const CATEGORY_LABELS: Record<CategoryId, { en: string; es: string }> = {
  needs: { en: "Needs & wants", es: "Necesidades" },
  people: { en: "People", es: "Personas" },
  actions: { en: "Actions", es: "Acciones" },
  emotions: { en: "Feelings", es: "Sentimientos" },
  objects: { en: "Objects", es: "Objetos" },
  food: { en: "Food & drink", es: "Comida y bebida" },
  places: { en: "Places", es: "Lugares" },
  social: { en: "Social", es: "Social" },
};

const m = (
  id: string,
  file: string,
  category: CategoryId,
  core: boolean,
  en: string,
  es: string,
): StarterSymbol => ({ id, file, source: "mulberry", category, core, en, es });

const o = (
  id: string,
  file: string,
  category: CategoryId,
  core: boolean,
  en: string,
  es: string,
): StarterSymbol => ({ id, file, source: "original", category, core, en, es });

const BASE: StarterSymbol[] = [
  m("want", "want_,_to.svg", "needs", true, "want", "quiero"),
  m("more", "more.svg", "needs", true, "more", "más"),
  m("help", "help_,_to.svg", "needs", true, "help", "ayuda"),
  o("stop", "stop.svg", "needs", true, "stop", "para"),
  m("all-done", "finish.svg", "needs", true, "all done", "terminé"),
  o("please", "please.svg", "needs", true, "please", "por favor"),
  o("mine", "mine.svg", "needs", true, "mine", "mío"),
  o("need", "need.svg", "needs", true, "need", "necesito"),
  m("wait", "wait_,_to.svg", "needs", true, "wait", "espera"),
  m("now", "now.svg", "needs", true, "now", "ahora"),
  o("again", "again.svg", "needs", true, "again", "otra vez"),
  m("big", "large.svg", "needs", true, "big", "grande"),
  m("little", "little.svg", "needs", true, "little", "pequeño"),
  m("hot", "hot.svg", "needs", true, "hot", "caliente"),
  m("cold", "snow.svg", "needs", true, "cold", "frío"),
  m("on", "on.svg", "needs", true, "on", "puesto"),
  m("off", "off.svg", "needs", true, "off", "apagado"),

  m("i", "I.svg", "people", true, "I", "yo"),
  o("you", "you.svg", "people", true, "you", "tú"),
  o("we", "we.svg", "people", true, "we", "nosotros"),
  m("mom", "mum_parent.svg", "people", false, "mom", "mamá"),
  m("dad", "dad_parent.svg", "people", false, "dad", "papá"),
  o("friend", "friend.svg", "people", false, "friend", "amigo"),
  m("teacher", "teacher_1a.svg", "people", false, "teacher", "profe"),
  m("baby", "baby.svg", "people", false, "baby", "bebé"),
  m("family", "family.svg", "people", false, "family", "familia"),

  m("go", "go_,_to.svg", "actions", true, "go", "vamos"),
  m("eat", "eat_,_to.svg", "actions", true, "eat", "comer"),
  m("drink", "drink.svg", "actions", true, "drink", "beber"),
  m("play", "play_,_to.svg", "actions", true, "play", "jugar"),
  m("like", "thumbs.svg", "actions", true, "like", "me gusta"),
  m("see", "look_,_to.svg", "actions", true, "see", "ver"),
  m("come", "come_,_to.svg", "actions", true, "come", "ven"),
  m("get", "get_,_to.svg", "actions", true, "get", "toma"),
  m("give", "give_,_to.svg", "actions", true, "give", "da"),
  m("open", "open.svg", "actions", true, "open", "abre"),
  m("close", "close_,_to.svg", "actions", true, "close", "cierra"),
  m("sit", "sit_,_to.svg", "actions", true, "sit", "sienta"),
  m("sleep", "sleep_male_,_to.svg", "actions", true, "sleep", "dormir"),
  m("wash", "wash_hands_,_to.svg", "actions", true, "wash", "lavar"),
  m("listen", "hear_,_to.svg", "actions", true, "listen", "escucha"),
  m("read", "read_,_to.svg", "actions", true, "read", "lee"),
  m("walk", "walk_,_to.svg", "actions", true, "walk", "camina"),
  m("up", "up.svg", "actions", true, "up", "arriba"),
  m("down", "down.svg", "actions", true, "down", "abajo"),
  m("in", "in.svg", "actions", true, "in", "dentro"),
  m("out", "out.svg", "actions", true, "out", "fuera"),

  o("feel", "feel.svg", "emotions", true, "feel", "siento"),
  m("happy", "happy_lady.svg", "emotions", true, "happy", "feliz"),
  m("sad", "sad_lady.svg", "emotions", true, "sad", "triste"),
  m("angry", "angry_lady.svg", "emotions", true, "angry", "enojado"),
  m("scared", "afraid_lady.svg", "emotions", true, "scared", "miedo"),
  m("tired", "yawn_,_to.svg", "emotions", true, "tired", "cansado"),
  m("hurt", "plaster.svg", "emotions", true, "hurt", "duele"),
  m("excited", "excited_lady.svg", "emotions", true, "excited", "emocionado"),
  m("quiet", "quiet.svg", "emotions", true, "quiet", "silencio"),
  m("love", "heart.svg", "emotions", true, "love", "amor"),
  m("sick", "thermometer.svg", "emotions", true, "sick", "enfermo"),

  m("ball", "ball.svg", "objects", false, "ball", "pelota"),
  m("book", "notebook.svg", "objects", false, "book", "libro"),
  m("toy", "toys.svg", "objects", false, "toy", "juguete"),
  m("car", "car.svg", "objects", false, "car", "carro"),
  m("phone", "mobile_phone.svg", "objects", false, "phone", "teléfono"),
  m("computer", "laptop.svg", "objects", false, "computer", "computadora"),
  m("shoes", "trainers.svg", "objects", false, "shoes", "zapatos"),
  m("blanket", "blanket.svg", "objects", false, "blanket", "manta"),
  m("crayon", "crayon.svg", "objects", false, "crayon", "crayón"),
  m("blocks", "bricks.svg", "objects", false, "blocks", "bloques"),

  m("apple", "apple.svg", "food", false, "apple", "manzana"),
  m("water", "water.svg", "food", false, "water", "agua"),
  m("milk", "milk.svg", "food", false, "milk", "leche"),
  m("cookie", "biscuits.svg", "food", false, "cookie", "galleta"),
  m("banana", "banana.svg", "food", false, "banana", "plátano"),
  m("juice", "orange_juice.svg", "food", false, "juice", "jugo"),
  m("snack", "crisps.svg", "food", false, "snack", "merienda"),
  m("sandwich", "sandwich.svg", "food", false, "sandwich", "sándwich"),
  m("cracker", "cracker.svg", "food", false, "cracker", "cracker"),
  m("yogurt", "yogurt.svg", "food", false, "yogurt", "yogur"),

  m("home", "house.svg", "places", false, "home", "casa"),
  m("school", "school.svg", "places", false, "school", "cole"),
  m("swing", "swing.svg", "places", false, "swing", "columpio"),
  m("bathroom", "toilet.svg", "places", false, "bathroom", "baño"),
  m("outside", "outside.svg", "places", false, "outside", "afuera"),
  m("store", "shop.svg", "places", false, "store", "tienda"),
  m("room", "room.svg", "places", false, "room", "cuarto"),
  m("bed", "bed_time.svg", "places", false, "bed", "cama"),
  m("kitchen", "cooker.svg", "places", false, "kitchen", "cocina"),

  m("yes", "correct.svg", "social", true, "yes", "sí"),
  m("no", "mistake_no_wrong.svg", "social", true, "no", "no"),
  m("hi", "hello.svg", "social", true, "hi", "hola"),
  o("bye", "goodbye.svg", "social", true, "bye", "adiós"),
  o("thank-you", "thank-you.svg", "social", true, "thank you", "gracias"),
  o("sorry", "sorry.svg", "social", true, "sorry", "perdón"),
  m("good", "good.svg", "social", true, "good", "bien"),
  m("wow", "surprised_lady.svg", "social", true, "wow", "guau"),
];

export const STARTER: StarterSymbol[] = BASE.map((item) => ({
  ...item,
  source: "custom" as const,
  file: `${item.id}.webp`,
}));

const ids = STARTER.map((item) => item.id);
if (new Set(ids).size !== ids.length) {
  throw new Error("Duplicate starter symbol id");
}

export const QUICK_IDS = {
  beginner: ["want", "more", "help", "stop", "eat", "drink"],
  intermediate: ["i", "want", "more", "help", "stop", "go", "eat", "drink", "play", "like", "yes", "no"],
} as const;

export function symbolUrl(source: SymbolSource, file: string): string {
  if (source === "custom") return `/symbols/custom/${encodeURIComponent(file)}`;
  return `/symbols/${source}/${encodeURIComponent(file)}`;
}

export function starterById(id: string): StarterSymbol | undefined {
  return STARTER.find((item) => item.id === id);
}
