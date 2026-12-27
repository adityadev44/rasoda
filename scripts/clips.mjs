/* The 12 spoken test clips: what is said, the cart it starts from, and the cart it should give. */
const usual = [["dal", 1], ["paneer", 3]];
export const CLIPS = [
  // Hindi
  { file: "paneer-hatao", say: "पनीर हटा दो, दही डाल दो", from: "owner", cart: usual, want: "dal 1, curd 1" },
  { file: "dal-khatam", say: "दाल ख़त्म। पनीर भी, छह लोग हैं।", from: "cook", cart: [], want: "dal 1, paneer 3" },
  { file: "aloo-pyaz", say: "आलू और प्याज़ ख़त्म हो गए हैं", from: "cook", cart: [], want: "potato 1, onion 1" },
  { file: "dal-do-kilo", say: "दाल दो किलो कर दो", from: "owner", cart: usual, want: "dal 2, paneer 3" },
  // Hinglish
  { file: "doodh-bread", say: "एक लीटर दूध, और ब्रेड", from: "owner", cart: [], want: "milk 1, bread 1" },
  { file: "milk-add", say: "Milk add कर दो, और paneer remove कर दो", from: "owner", cart: usual, want: "dal 1, milk 1" },
  { file: "bhaiya-kaju", say: "भैया ने हाँ बोला है, दो किलो काजू", from: "cook", cart: [], want: "cashew 4" },
  { file: "chai-biscuit", say: "Guests आ रहे हैं, चाय और biscuit चाहिए", from: "cook", cart: [], want: "tea 1, biscuit 1" },
  // English
  { file: "en-milk-bread", say: "Please add one litre of milk and some bread", from: "owner", cart: [], want: "milk 1, bread 1" },
  { file: "en-remove", say: "Remove the paneer and add curd", from: "owner", cart: usual, want: "dal 1, curd 1" },
  { file: "en-finished", say: "The rice is finished, and we need tomatoes", from: "cook", cart: [], want: "rice 1, tomato 1" },
  { file: "en-two-kilos", say: "Make the dal two kilos", from: "owner", cart: usual, want: "dal 2, paneer 3" },
];
