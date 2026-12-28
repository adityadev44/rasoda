/* The 30 lines real people say for the voice test, the cart each one starts from, and the cart it should give.
   "asks" means nothing should be bought: the app should say it didn't catch that, or that the store doesn't have it. */
const usual = [["dal", 1], ["paneer", 3]];
const cook = (say, want) => ({ say, want, from: "cook", cart: [] }), owner = (say, want, cart = usual) => ({ say, want, from: "owner", cart });
export const VOICES = [
  // 1 to 15: say these the way a cook would
  cook("दाल ख़त्म। पनीर भी, छह लोग हैं।", "dal 1, paneer 3"),
  cook("यार मुझे दही चाहिए, और पनीर चाहिए, और आलू चाहिए", "curd 1, paneer 1, potato 1"),
  cook("आलू और प्याज़ ख़त्म हो गए हैं", "potato 1, onion 1"),
  cook("दीदी, चीनी नहीं है, चाय पत्ती भी नहीं है", "sugar 1, tea 1"),
  cook("आटा ख़त्म हो गया", "atta 1"),
  cook("हरी मिर्च, अदरक और लहसुन मँगवा दो", "chilli 1, ginger 1, garlic 1"),
  cook("दो लीटर दूध चाहिए", "milk 2"),
  cook("मूंग दाल और चना दाल दोनों ख़त्म हैं", "moong 1, chanadal 1"),
  cook("नमक और हल्दी ले आना", "salt 1, turmeric 1"),
  cook("भैया ने हाँ बोला है, दो किलो काजू", "cashew 4"),
  cook("भिंडी, गोभी और टमाटर", "bhindi 1, cauliflower 1, tomato 1"),
  cook("सरसों का तेल ख़त्म हो रहा है", "mustardoil 1"),
  cook("बर्तन धोने वाला साबुन चाहिए", "dish 1"),
  cook("अंडे ख़त्म हो गए", "egg 1"),
  cook("अच्छा, ठीक है दीदी", "asks"),
  // 16 to 25: Kokilaben changes her cart. It starts with dal 1 kg and paneer 600 g
  owner("Paneer hata do, dahi daal do", "dal 1, curd 1"),
  owner("Dal do kilo kar do", "dal 2, paneer 3"),
  owner("Milk add kar do, aur paneer remove kar do", "dal 1, milk 1"),
  owner("Paneer chaar logon ke liye", "dal 1, paneer 2"),
  owner("Ek kilo chini aur ek bread daal do", "dal 1, paneer 3, sugar 1, bread 1"),
  owner("Butter bhi, aur do packet biscuit", "dal 1, paneer 3, butter 1, biscuit 2"),
  owner("Dal nahi chahiye", "paneer 3"),
  owner("Seb aur kele daal do", "dal 1, paneer 3, apple 1, banana 1"),
  owner("Paneer rehne do, mushroom daal do", "dal 1, mushroom 1"),
  owner("Haan theek hai", "asks"),
  // 26 to 30: English
  owner("Please add one litre of milk and some bread", "milk 1, bread 1", []),
  owner("Remove the paneer and add curd", "dal 1, curd 1"),
  owner("Make the dal two kilos", "dal 2, paneer 3"),
  owner("We need onions, tomatoes and a kilo of sugar", "onion 1, tomato 1, sugar 1", []),
  owner("Add a dozen eggs please", "dal 1, paneer 3, egg 2"),
];
