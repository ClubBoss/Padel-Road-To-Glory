export type Pair = readonly [string, string];
export const SERIES: Record<number, Pair> = { 1: ['Backyard', 'Задний двор'], 2: ['Northglass', 'Северное стекло'], 3: ['Saltline', 'Солтлайн'], 4: ['Crown', 'Корона'] };
export const IDENTITY: Record<string, Pair> = { common: ['Rally', 'Ралли'], rare: ['Match', 'Матч'], epic: ['Pro', 'Про'], legendary: ['Signature', 'Сигнатура'] };
export const SLOTS: Record<string, Pair> = {
  racket: ['Racket', 'Ракетка'], shoes: ['Shoes', 'Кроссовки'], jersey: ['Jersey', 'Футболка'],
  shorts: ['Shorts', 'Шорты'], overgrip: ['Overgrip', 'Обмотка'], wristband: ['Wristband', 'Напульсник'],
};
export const GRADES: Record<string, Pair> = { common: ['Common', 'Обычная'], rare: ['Rare', 'Редкая'], epic: ['Epic', 'Эпическая'], legendary: ['Legendary', 'Легендарная'] };
