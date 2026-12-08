require("dotenv").config();

const mongoose = require("mongoose");

const cakeSchema = new mongoose.Schema({
  name: String,
  category: String,
  description: String,
  imageUrl: String,
  imageAlt: String,
  aspect: String,
  column: Number,
  createdAt: Date
});

const Cake = mongoose.model("Cake", cakeSchema);

const sampleCakes = [
  {
    name: "Bánh kem dâu tây",
    category: "Bánh kem",
    description: "Kem tươi mềm mịn, dâu tây chín mọng và cốt bánh vanilla.",
    imageUrl: "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Bánh kem dâu trang trí hoa quả tươi",
    aspect: "landscape",
    column: 1
  },
  {
    name: "Bánh tart trái cây",
    category: "Bánh ngọt",
    description: "Đế tart giòn thơm phủ kem trứng và trái cây theo mùa.",
    imageUrl: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Bánh tart nhỏ với trái cây tươi",
    aspect: "landscape",
    column: 1
  },
  {
    name: "Bánh mousse chocolate",
    category: "Bánh kem",
    description: "Mousse chocolate đậm vị, nhẹ xốp và phủ lớp cacao mịn.",
    imageUrl: "https://images.unsplash.com/photo-1571115764595-644a1f56a55c?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Bánh chocolate mềm mịn",
    aspect: "portrait",
    column: 2
  },
  {
    name: "Bánh mì hoa cúc",
    category: "Bánh mì",
    description: "Bánh mì bơ thơm, ruột mềm dai và thoảng hương hoa cúc.",
    imageUrl: "https://images.unsplash.com/photo-1608198093002-ad4e005484df?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Ổ bánh mì vàng mới nướng",
    aspect: "landscape",
    column: 3
  },
  {
    name: "Croissant bơ Pháp",
    category: "Bánh mì",
    description: "Nhiều lớp bột cán bơ, vỏ giòn vàng và ruột xốp thơm.",
    imageUrl: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Bánh croissant vàng giòn",
    aspect: "landscape",
    column: 3
  },
  {
    name: "Bánh quy bơ hạnh nhân",
    category: "Bánh quy",
    description: "Bánh quy bơ giòn tan với hạnh nhân rang thơm.",
    imageUrl: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Bánh quy bơ nướng vàng",
    aspect: "landscape",
    column: 3
  },
  {
    name: "Bánh cuộn trà xanh",
    category: "Bánh ngọt",
    description: "Cốt bánh trà xanh cuộn kem sữa thanh dịu.",
    imageUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Bánh cuộn kem trà xanh",
    aspect: "landscape",
    column: 1
  },
  {
    name: "Bánh cupcake vanilla",
    category: "Bánh ngọt",
    description: "Cupcake vanilla phủ kem bơ nhẹ và trang trí tinh tế.",
    imageUrl: "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?auto=format&fit=crop&w=1000&q=85",
    imageAlt: "Cupcake vanilla phủ kem",
    aspect: "landscape",
    column: 2
  }
];

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Thiếu MONGODB_URI. Hãy tạo file .env theo mẫu .env.example.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const count = await Cake.countDocuments();

  if (count > 0) {
    console.log(`MongoDB đã có ${count} món bánh; giữ nguyên dữ liệu hiện tại.`);
    return;
  }

  await Cake.insertMany(sampleCakes);
  console.log(`Đã thêm ${sampleCakes.length} món bánh mẫu.`);
}

seed()
  .catch((error) => {
    console.error("Không thể tạo dữ liệu mẫu:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
