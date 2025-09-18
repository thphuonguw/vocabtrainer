export const SEED_TOPICS = [
  {
    name: 'Family',
    nameVi: 'Gia đình',
    description: 'Basic family members and relationships',
    descriptionVi: 'Các thành viên trong gia đình và mối quan hệ',
    icon: '👨‍👩‍👧‍👦',
    color: '#3B82F6',
    level: 'A1',
    sortOrder: 1
  },
  {
    name: 'Food',
    nameVi: 'Thức ăn',
    description: 'Common foods and drinks',
    descriptionVi: 'Thức ăn và đồ uống thông dụng',
    icon: '🍎',
    color: '#10B981',
    level: 'A1',
    sortOrder: 2
  },
  {
    name: 'Animals',
    nameVi: 'Động vật',
    description: 'Common animals and pets',
    descriptionVi: 'Động vật thông dụng và thú cưng',
    icon: '🐶',
    color: '#F59E0B',
    level: 'A1',
    sortOrder: 3
  },
  {
    name: 'Colors',
    nameVi: 'Màu sắc',
    description: 'Basic colors',
    descriptionVi: 'Các màu sắc cơ bản',
    icon: '🎨',
    color: '#EF4444',
    level: 'A1',
    sortOrder: 4
  },
  {
    name: 'Body',
    nameVi: 'Cơ thể',
    description: 'Parts of the body',
    descriptionVi: 'Các bộ phận cơ thể',
    icon: '👤',
    color: '#8B5CF6',
    level: 'A1',
    sortOrder: 5
  },
  {
    name: 'Clothes',
    nameVi: 'Quần áo',
    description: 'Clothing and accessories',
    descriptionVi: 'Quần áo và phụ kiện',
    icon: '👕',
    color: '#EC4899',
    level: 'A1',
    sortOrder: 6
  },
  {
    name: 'Weather',
    nameVi: 'Thời tiết',
    description: 'Weather conditions',
    descriptionVi: 'Các điều kiện thời tiết',
    icon: '🌤️',
    color: '#06B6D4',
    level: 'A1',
    sortOrder: 7
  },
  {
    name: 'School',
    nameVi: 'Trường học',
    description: 'School subjects and activities',
    descriptionVi: 'Các môn học và hoạt động ở trường',
    icon: '🎓',
    color: '#F97316',
    level: 'A2',
    sortOrder: 8
  },
  {
    name: 'Travel',
    nameVi: 'Du lịch',
    description: 'Travel and transportation',
    descriptionVi: 'Du lịch và phương tiện giao thông',
    icon: '✈️',
    color: '#84CC16',
    level: 'A2',
    sortOrder: 9
  },
  {
    name: 'Work',
    nameVi: 'Công việc',
    description: 'Jobs and workplace',
    descriptionVi: 'Nghề nghiệp và nơi làm việc',
    icon: '💼',
    color: '#6366F1',
    level: 'B1',
    sortOrder: 10
  },
  {
    name: 'Health',
    nameVi: 'Sức khỏe',
    description: 'Health and medical terms',
    descriptionVi: 'Sức khỏe và thuật ngữ y tế',
    icon: '🏥',
    color: '#EF4444',
    level: 'B1',
    sortOrder: 11
  },
  {
    name: 'Technology',
    nameVi: 'Công nghệ',
    description: 'Technology and computers',
    descriptionVi: 'Công nghệ và máy tính',
    icon: '💻',
    color: '#374151',
    level: 'B2',
    sortOrder: 12
  }
];

export const SEED_VOCABULARIES: Record<string, any[]> = {
  Family: [
    { word: 'mother', meaning: 'mẹ', pronunciation: 'ˈmʌðər', example: 'My mother is a teacher.', exampleVi: 'Mẹ tôi là giáo viên.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'father', meaning: 'cha, bố', pronunciation: 'ˈfɑːðər', example: 'My father works in an office.', exampleVi: 'Bố tôi làm việc ở văn phòng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'sister', meaning: 'chị/em gái', pronunciation: 'ˈsɪstər', example: 'I have one sister.', exampleVi: 'Tôi có một chị gái.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'brother', meaning: 'anh/em trai', pronunciation: 'ˈbrʌðər', example: 'My brother is younger than me.', exampleVi: 'Em trai tôi nhỏ tuổi hơn tôi.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'grandmother', meaning: 'bà', pronunciation: 'ˈɡrænˌmʌðər', example: 'My grandmother tells great stories.', exampleVi: 'Bà tôi kể những câu chuyện hay.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'grandfather', meaning: 'ông', pronunciation: 'ˈɡrænˌfɑːðər', example: 'My grandfather likes fishing.', exampleVi: 'Ông tôi thích câu cá.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'parents', meaning: 'bố mẹ', pronunciation: 'ˈperənts', example: 'My parents are very kind.', exampleVi: 'Bố mẹ tôi rất tốt bụng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'child', meaning: 'đứa trẻ', pronunciation: 'tʃaɪld', example: 'The child is playing.', exampleVi: 'Đứa trẻ đang chơi.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'children', meaning: 'những đứa trẻ', pronunciation: 'ˈtʃɪldrən', example: 'Children love to play games.', exampleVi: 'Trẻ em thích chơi game.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'family', meaning: 'gia đình', pronunciation: 'ˈfæməli', example: 'I love my family.', exampleVi: 'Tôi yêu gia đình mình.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' }
  ],
  
  Food: [
    { word: 'apple', meaning: 'táo', pronunciation: 'ˈæpəl', example: 'I eat an apple every day.', exampleVi: 'Tôi ăn một quả táo mỗi ngày.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'bread', meaning: 'bánh mì', pronunciation: 'bred', example: 'We have bread for breakfast.', exampleVi: 'Chúng tôi ăn bánh mì vào bữa sáng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'water', meaning: 'nước', pronunciation: 'ˈwɔːtər', example: 'Drink plenty of water.', exampleVi: 'Hãy uống nhiều nước.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'rice', meaning: 'cơm/gạo', pronunciation: 'raɪs', example: 'Rice is a staple food.', exampleVi: 'Cơm là thực phẩm chính.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'chicken', meaning: 'thịt gà', pronunciation: 'ˈtʃɪkɪn', example: 'We had chicken for dinner.', exampleVi: 'Chúng tôi ăn thịt gà vào bữa tối.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'meat', meaning: 'thịt', pronunciation: 'miːt', example: 'I like to eat meat.', exampleVi: 'Tôi thích ăn thịt.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'milk', meaning: 'sữa', pronunciation: 'mɪlk', example: 'Children need to drink milk.', exampleVi: 'Trẻ em cần uống sữa.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'egg', meaning: 'trứng', pronunciation: 'eɡ', example: 'I like fried eggs.', exampleVi: 'Tôi thích trứng chiên.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'vegetable', meaning: 'rau', pronunciation: 'ˈvedʒtəbəl', example: 'Eat more vegetables.', exampleVi: 'Hãy ăn nhiều rau hơn.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'fruit', meaning: 'trái cây', pronunciation: 'fruːt', example: 'Fruit is healthy.', exampleVi: 'Trái cây tốt cho sức khỏe.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' }
  ],

  Animals: [
    { word: 'dog', meaning: 'chó', pronunciation: 'dɔːɡ', example: 'The dog is very friendly.', exampleVi: 'Con chó rất thân thiện.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'cat', meaning: 'mèo', pronunciation: 'kæt', example: 'The cat is sleeping.', exampleVi: 'Con mèo đang ngủ.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'bird', meaning: 'chim', pronunciation: 'bɜːrd', example: 'The bird is singing.', exampleVi: 'Con chim đang hót.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'fish', meaning: 'cá', pronunciation: 'fɪʃ', example: 'Fish live in water.', exampleVi: 'Cá sống trong nước.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'elephant', meaning: 'voi', pronunciation: 'ˈeləfənt', example: 'The elephant is very big.', exampleVi: 'Con voi rất to.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'tiger', meaning: 'hổ', pronunciation: 'ˈtaɪɡər', example: 'The tiger is a wild animal.', exampleVi: 'Hổ là động vật hoang dã.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'lion', meaning: 'sư tử', pronunciation: 'ˈlaɪən', example: 'The lion is the king of animals.', exampleVi: 'Sư tử là vua của các loài động vật.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'horse', meaning: 'ngựa', pronunciation: 'hɔːrs', example: 'The horse runs very fast.', exampleVi: 'Con ngựa chạy rất nhanh.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'cow', meaning: 'bò', pronunciation: 'kaʊ', example: 'The cow gives us milk.', exampleVi: 'Con bò cho chúng ta sữa.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'pig', meaning: 'heo/lợn', pronunciation: 'pɪɡ', example: 'The pig is in the farm.', exampleVi: 'Con heo ở trong trang trại.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' }
  ],

  Colors: [
    { word: 'red', meaning: 'màu đỏ', pronunciation: 'red', example: 'The apple is red.', exampleVi: 'Quả táo có màu đỏ.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'blue', meaning: 'màu xanh dương', pronunciation: 'bluː', example: 'The sky is blue.', exampleVi: 'Bầu trời có màu xanh dương.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'green', meaning: 'màu xanh lá', pronunciation: 'ɡriːn', example: 'The grass is green.', exampleVi: 'Cỏ có màu xanh lá.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'yellow', meaning: 'màu vàng', pronunciation: 'ˈjeloʊ', example: 'The sun is yellow.', exampleVi: 'Mặt trời có màu vàng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'black', meaning: 'màu đen', pronunciation: 'blæk', example: 'The cat is black.', exampleVi: 'Con mèo có màu đen.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'white', meaning: 'màu trắng', pronunciation: 'waɪt', example: 'Snow is white.', exampleVi: 'Tuyết có màu trắng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'orange', meaning: 'màu cam', pronunciation: 'ˈɔːrɪndʒ', example: 'The orange is orange.', exampleVi: 'Quả cam có màu cam.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'purple', meaning: 'màu tím', pronunciation: 'ˈpɜːrpəl', example: 'The flower is purple.', exampleVi: 'Bông hoa có màu tím.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'pink', meaning: 'màu hồng', pronunciation: 'pɪŋk', example: 'The dress is pink.', exampleVi: 'Chiếc váy có màu hồng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'brown', meaning: 'màu nâu', pronunciation: 'braʊn', example: 'The tree is brown.', exampleVi: 'Thân cây có màu nâu.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' }
  ],

  Body: [
    { word: 'head', meaning: 'đầu', pronunciation: 'hed', example: 'I have a headache.', exampleVi: 'Tôi bị đau đầu.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'eye', meaning: 'mắt', pronunciation: 'aɪ', example: 'I have two eyes.', exampleVi: 'Tôi có hai mắt.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'nose', meaning: 'mũi', pronunciation: 'noʊz', example: 'I smell with my nose.', exampleVi: 'Tôi ngửi bằng mũi.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'mouth', meaning: 'miệng', pronunciation: 'maʊθ', example: 'I eat with my mouth.', exampleVi: 'Tôi ăn bằng miệng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'ear', meaning: 'tai', pronunciation: 'ɪr', example: 'I hear with my ears.', exampleVi: 'Tôi nghe bằng tai.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'hand', meaning: 'tay', pronunciation: 'hænd', example: 'I write with my hand.', exampleVi: 'Tôi viết bằng tay.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'foot', meaning: 'bàn chân', pronunciation: 'fʊt', example: 'I walk with my feet.', exampleVi: 'Tôi đi bằng chân.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'leg', meaning: 'chân', pronunciation: 'leɡ', example: 'My leg hurts.', exampleVi: 'Chân tôi đau.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'arm', meaning: 'cánh tay', pronunciation: 'ɑːrm', example: 'I have two arms.', exampleVi: 'Tôi có hai cánh tay.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'finger', meaning: 'ngón tay', pronunciation: 'ˈfɪŋɡər', example: 'I have ten fingers.', exampleVi: 'Tôi có mười ngón tay.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' }
  ],

  Clothes: [
    { word: 'shirt', meaning: 'áo sơ mi', pronunciation: 'ʃɜːrt', example: 'I wear a white shirt.', exampleVi: 'Tôi mặc áo sơ mi trắng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'pants', meaning: 'quần dài', pronunciation: 'pænts', example: 'These pants are too big.', exampleVi: 'Chiếc quần này quá rộng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'dress', meaning: 'váy', pronunciation: 'dres', example: 'She wears a beautiful dress.', exampleVi: 'Cô ấy mặc một chiếc váy đẹp.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'shoes', meaning: 'giày', pronunciation: 'ʃuːz', example: 'My shoes are comfortable.', exampleVi: 'Giày của tôi rất thoải mái.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'hat', meaning: 'mũ', pronunciation: 'hæt', example: 'I wear a hat in the sun.', exampleVi: 'Tôi đội mũ khi có nắng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'jacket', meaning: 'áo khoác', pronunciation: 'ˈdʒækɪt', example: 'It\'s cold, wear a jacket.', exampleVi: 'Trời lạnh, hãy mặc áo khoác.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'skirt', meaning: 'chân váy', pronunciation: 'skɜːrt', example: 'The skirt is very pretty.', exampleVi: 'Chiếc chân váy rất đẹp.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'socks', meaning: 'tất', pronunciation: 'sɑːks', example: 'I need clean socks.', exampleVi: 'Tôi cần tất sạch.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'tie', meaning: 'cà vạt', pronunciation: 'taɪ', example: 'He wears a red tie.', exampleVi: 'Anh ấy đeo cà vạt đỏ.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'coat', meaning: 'áo choàng', pronunciation: 'koʊt', example: 'The coat is warm.', exampleVi: 'Chiếc áo choàng rất ấm.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' }
  ],

  Weather: [
    { word: 'sunny', meaning: 'nắng', pronunciation: 'ˈsʌni', example: 'It\'s sunny today.', exampleVi: 'Hôm nay trời nắng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'rainy', meaning: 'mưa', pronunciation: 'ˈreɪni', example: 'It\'s rainy outside.', exampleVi: 'Bên ngoài đang mưa.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'cloudy', meaning: 'có mây', pronunciation: 'ˈklaʊdi', example: 'The sky is cloudy.', exampleVi: 'Bầu trời có nhiều mây.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'windy', meaning: 'có gió', pronunciation: 'ˈwɪndi', example: 'It\'s very windy today.', exampleVi: 'Hôm nay rất có gió.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'cold', meaning: 'lạnh', pronunciation: 'koʊld', example: 'The weather is cold.', exampleVi: 'Thời tiết lạnh.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'hot', meaning: 'nóng', pronunciation: 'hɑːt', example: 'Summer is very hot.', exampleVi: 'Mùa hè rất nóng.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'warm', meaning: 'ấm', pronunciation: 'wɔːrm', example: 'Spring is warm.', exampleVi: 'Mùa xuân ấm áp.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'cool', meaning: 'mát', pronunciation: 'kuːl', example: 'Autumn is cool.', exampleVi: 'Mùa thu mát mẻ.', level: 'A1', difficulty: 'easy', partOfSpeech: 'adjective', partOfSpeechVi: 'tính từ' },
    { word: 'snow', meaning: 'tuyết', pronunciation: 'snoʊ', example: 'Snow is falling.', exampleVi: 'Tuyết đang rơi.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' },
    { word: 'rain', meaning: 'mưa', pronunciation: 'reɪn', example: 'The rain is heavy.', exampleVi: 'Trời mưa to.', level: 'A1', difficulty: 'easy', partOfSpeech: 'noun', partOfSpeechVi: 'danh từ' }
  ]
};
