import type { Difficulty } from "@/lib/types";

export type TrialKind = "pick" | "find" | "build";

export type TrialTemplate = {
  id: string;
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  kind: TrialKind;
  target: string[];
  choices: string[];
  en: string;
  es: string;
};

export const TRIALS: TrialTemplate[] = [
  { id: "s1-water", stage: 1, kind: "pick", target: ["water"], choices: ["water", "milk"], en: "You want water. Tap water.", es: "Quieres agua. Toca agua." },
  { id: "s1-cookie", stage: 1, kind: "pick", target: ["cookie"], choices: ["cookie", "apple"], en: "You want a cookie. Tap cookie.", es: "Quieres una galleta. Toca galleta." },
  { id: "s1-ball", stage: 1, kind: "pick", target: ["ball"], choices: ["ball", "book"], en: "You want the ball. Tap ball.", es: "Quieres la pelota. Toca pelota." },
  { id: "s1-help", stage: 1, kind: "pick", target: ["help"], choices: ["help", "stop"], en: "You need help. Tap help.", es: "Necesitas ayuda. Toca ayuda." },
  { id: "s1-mom", stage: 1, kind: "pick", target: ["mom"], choices: ["mom", "dad"], en: "Tap mom.", es: "Toca mamá." },
  { id: "s1-juice", stage: 1, kind: "pick", target: ["juice"], choices: ["juice", "milk"], en: "You want juice. Tap juice.", es: "Quieres jugo. Toca jugo." },
  { id: "s1-toy", stage: 1, kind: "pick", target: ["toy"], choices: ["toy", "car"], en: "You want the toy. Tap toy.", es: "Quieres el juguete. Toca juguete." },
  { id: "s1-play", stage: 1, kind: "pick", target: ["play"], choices: ["play", "sleep"], en: "You want to play. Tap play.", es: "Quieres jugar. Toca jugar." },

  { id: "s2-help", stage: 2, kind: "find", target: ["help"], choices: [], en: "Find help.", es: "Busca ayuda." },
  { id: "s2-eat", stage: 2, kind: "find", target: ["eat"], choices: [], en: "Find eat.", es: "Busca comer." },
  { id: "s2-happy", stage: 2, kind: "find", target: ["happy"], choices: [], en: "Find happy.", es: "Busca feliz." },
  { id: "s2-home", stage: 2, kind: "find", target: ["home"], choices: [], en: "Find home.", es: "Busca casa." },
  { id: "s2-apple", stage: 2, kind: "find", target: ["apple"], choices: [], en: "Find apple.", es: "Busca manzana." },
  { id: "s2-dad", stage: 2, kind: "find", target: ["dad"], choices: [], en: "Find dad.", es: "Busca papá." },
  { id: "s2-book", stage: 2, kind: "find", target: ["book"], choices: [], en: "Find book.", es: "Busca libro." },
  { id: "s2-thanks", stage: 2, kind: "find", target: ["thank-you"], choices: [], en: "Find thank you.", es: "Busca gracias." },

  { id: "s3-stop", stage: 3, kind: "pick", target: ["stop"], choices: ["go", "come", "wait", "stop", "sit", "walk"], en: "Touch stop.", es: "Toca para." },
  { id: "s3-apple", stage: 3, kind: "pick", target: ["apple"], choices: ["banana", "cookie", "apple", "juice", "milk", "sandwich"], en: "Touch apple.", es: "Toca manzana." },
  { id: "s3-sad", stage: 3, kind: "pick", target: ["sad"], choices: ["happy", "sad", "angry", "tired", "scared", "quiet"], en: "Touch sad.", es: "Toca triste." },
  { id: "s3-you", stage: 3, kind: "pick", target: ["you"], choices: ["i", "you", "we", "mom", "friend", "baby"], en: "Touch you.", es: "Toca tú." },
  { id: "s3-more", stage: 3, kind: "pick", target: ["more"], choices: ["want", "more", "mine", "help", "please", "wait"], en: "Touch more.", es: "Toca más." },
  { id: "s3-bath", stage: 3, kind: "pick", target: ["bathroom"], choices: ["home", "school", "swing", "bathroom", "store", "kitchen"], en: "Touch bathroom.", es: "Toca baño." },
  { id: "s3-yes", stage: 3, kind: "pick", target: ["yes"], choices: ["yes", "no", "hi", "bye", "sorry", "wow"], en: "Touch yes.", es: "Toca sí." },
  { id: "s3-no", stage: 3, kind: "pick", target: ["no"], choices: ["yes", "no", "help", "stop", "please", "good"], en: "Touch no.", es: "Toca no." },

  { id: "s4-cookie", stage: 4, kind: "build", target: ["i", "want", "cookie"], choices: ["i", "want", "cookie", "more", "please", "stop", "milk"], en: "You want a cookie. Build the message.", es: "Quieres una galleta. Arma el mensaje." },
  { id: "s4-water", stage: 4, kind: "build", target: ["i", "want", "water"], choices: ["i", "want", "water", "juice", "please", "no"], en: "You want water. Build the message.", es: "Quieres agua. Arma el mensaje." },
  { id: "s4-ball", stage: 4, kind: "build", target: ["i", "want", "ball"], choices: ["i", "want", "ball", "book", "play", "stop"], en: "You want the ball. Build the message.", es: "Quieres la pelota. Arma el mensaje." },
  { id: "s4-help", stage: 4, kind: "build", target: ["i", "want", "help"], choices: ["i", "want", "help", "stop", "please", "wait"], en: "You want help. Build the message.", es: "Quieres ayuda. Arma el mensaje." },
  { id: "s4-juice", stage: 4, kind: "build", target: ["i", "want", "more", "juice"], choices: ["i", "want", "more", "juice", "milk", "please", "no"], en: "You want more juice. Build the message.", es: "Quieres más jugo. Arma el mensaje." },
  { id: "s4-book", stage: 4, kind: "build", target: ["i", "want", "book"], choices: ["i", "want", "book", "read", "toy", "yes"], en: "You want the book. Build the message.", es: "Quieres el libro. Arma el mensaje." },

  { id: "s5-help", stage: 5, kind: "pick", target: ["yes"], choices: ["yes", "no", "help", "stop"], en: "Do you want help? Tap yes.", es: "¿Quieres ayuda? Toca sí." },
  { id: "s5-stop", stage: 5, kind: "pick", target: ["no"], choices: ["yes", "no", "stop", "go"], en: "Do you want to stop? Tap no.", es: "¿Quieres parar? Toca no." },
  { id: "s5-eat", stage: 5, kind: "build", target: ["i", "want", "apple"], choices: ["i", "want", "apple", "cookie", "eat", "no"], en: "What do you want to eat?", es: "¿Qué quieres comer?" },
  { id: "s5-who", stage: 5, kind: "pick", target: ["mom"], choices: ["mom", "dad", "baby", "teacher"], en: "Who do you want? Tap mom.", es: "¿A quién quieres? Toca mamá." },
  { id: "s5-where", stage: 5, kind: "build", target: ["go", "home"], choices: ["go", "home", "school", "store", "stop"], en: "Where do you want to go? Home.", es: "¿A dónde quieres ir? A casa." },
  { id: "s5-done", stage: 5, kind: "pick", target: ["all-done"], choices: ["all-done", "more", "wait", "help"], en: "Are you finished? Tap all done.", es: "¿Terminaste? Toca terminé." },

  { id: "s6-ball", stage: 6, kind: "build", target: ["i", "see", "ball"], choices: ["i", "see", "ball", "car", "want", "like"], en: "You see a ball. Comment.", es: "Ves una pelota. Comenta." },
  { id: "s6-happy", stage: 6, kind: "build", target: ["i", "feel", "happy"], choices: ["i", "feel", "happy", "sad", "tired", "love"], en: "You feel happy. Comment.", es: "Te sientes feliz. Comenta." },
  { id: "s6-car", stage: 6, kind: "build", target: ["i", "see", "car"], choices: ["i", "see", "car", "ball", "home", "wow"], en: "You see a car. Comment.", es: "Ves un carro. Comenta." },
  { id: "s6-book", stage: 6, kind: "build", target: ["i", "like", "book"], choices: ["i", "like", "book", "toy", "read", "no"], en: "You like the book. Comment.", es: "Te gusta el libro. Comenta." },
  { id: "s6-tired", stage: 6, kind: "build", target: ["i", "feel", "tired"], choices: ["i", "feel", "tired", "happy", "sick", "sleep"], en: "You feel tired. Comment.", es: "Te sientes cansado. Comenta." },
  { id: "s6-home", stage: 6, kind: "build", target: ["i", "see", "home"], choices: ["i", "see", "home", "school", "outside", "go"], en: "You see home. Comment.", es: "Ves la casa. Comenta." },
];

export function trialsForStage(stage: number): TrialTemplate[] {
  return TRIALS.filter((trial) => trial.stage === stage);
}

export function adaptTrial(trial: TrialTemplate, difficulty: Difficulty): { target: string[]; choices: string[] } {
  let target = [...trial.target];
  if (trial.kind === "build") {
    if (difficulty === "beginner") {
      target = target.filter((id) => id !== "i" && id !== "please");
      if (target.length > 2) target = target.slice(-2);
      if (target.length === 0) target = trial.target.slice(0, 2);
    } else if (difficulty === "intermediate") {
      target = target.slice(0, 4);
    } else {
      target = target.slice(0, 6);
    }
  }
  if (trial.kind === "find") return { target, choices: [] };
  const field = difficulty === "beginner" ? 2 : difficulty === "intermediate" ? 4 : 6;
  const choices: string[] = [];
  for (const id of [...target, ...trial.choices]) {
    if (!choices.includes(id)) choices.push(id);
  }
  const minimum = Math.max(target.length, Math.min(field, choices.length));
  return { target, choices: choices.slice(0, Math.max(minimum, Math.min(field, choices.length))) };
}

export function sameOrder(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
