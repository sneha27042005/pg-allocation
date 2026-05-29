require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const PG = require('./models/PG');

const connectDB = require('./config/db');

const seedData = async () => {
    await connectDB();

    // Clear existing data
    await User.deleteMany({});
    await PG.deleteMany({});

    console.log('🗑️  Cleared existing data');

    // Create admin user
    const admin = await User.create({
        fullName: 'Admin User',
        email: 'admin@pgfinder.com',
        phone: '9876543210',
        password: 'admin123',
        role: 'admin',
        isPaid: true,
        subscriptionExpiry: new Date('2030-12-31')
    });

    // Create test student
    const student = await User.create({
        fullName: 'Test Student',
        email: 'student@test.com',
        phone: '9876543211',
        password: 'student123',
        role: 'student',
        department: 'Computer Science',
        year: '1st Year'
    });

    console.log('👤 Users created');

    // Sample PGs around Thalassery Engineering College area
    const samplePGs = [
        {
            name: "Green Valley PG",
            description: "A comfortable and affordable PG accommodation near Engineering College Thalassery. Well-maintained rooms with all basic amenities. Ideal for engineering students looking for a peaceful study environment.",
            address: {
                street: "Near Engineering College Gate",
                area: "Palayad",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670107"
            },
            location: { latitude: 11.7480, longitude: 75.4890 },
            owner: { name: "Rajesh Kumar", phone: "9847123456", email: "rajesh@example.com" },
            pricing: { singleRoom: 6000, doubleSharing: 4000, tripleSharing: 3000, fourSharing: 2500 },
            gender: "male",
            totalRooms: 20,
            availableRooms: 8,
            amenities: ["WiFi", "Food", "Hot Water", "Parking", "Power Backup", "Washing Machine"],
            rules: ["No smoking", "Gate closes at 10 PM", "No loud music after 9 PM", "Visitors allowed till 7 PM"],
            images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800", "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "200m", type: "college" },
                { name: "Thalassery Bus Stand", distance: "3km", type: "bus_stop" },
                { name: "Co-operative Hospital", distance: "2km", type: "hospital" }
            ],
            distanceFromCollege: "200m",
            isVerified: true,
            averageRating: 4.2,
            addedBy: admin._id
        },
        {
            name: "Sree Lakshmi Ladies PG",
            description: "Premium ladies PG with excellent security and home-like atmosphere. Spacious rooms with attached bathrooms. Homely Kerala food provided. Located in a safe residential area.",
            address: {
                street: "MG Road, Near Thalassery Court",
                area: "Thalassery Town",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670101"
            },
            location: { latitude: 11.7510, longitude: 75.4920 },
            owner: { name: "Lakshmi Devi", phone: "9847234567", email: "lakshmi@example.com" },
            pricing: { singleRoom: 7000, doubleSharing: 4500, tripleSharing: 3500, fourSharing: 0 },
            gender: "female",
            totalRooms: 15,
            availableRooms: 5,
            amenities: ["WiFi", "Food", "Hot Water", "AC", "CCTV", "Security", "Washing Machine", "Attached Bathroom"],
            rules: ["Gate closes at 9:30 PM", "No male visitors", "Maintain cleanliness", "ID proof mandatory"],
            images: ["https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800", "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "2.5km", type: "college" },
                { name: "Thalassery Railway Station", distance: "1km", type: "railway" },
                { name: "SBI ATM", distance: "100m", type: "atm" }
            ],
            distanceFromCollege: "2.5km",
            isVerified: true,
            averageRating: 4.5,
            addedBy: admin._id
        },
        {
            name: "Student's Paradise PG",
            description: "Budget-friendly PG designed specifically for engineering students. Study-friendly environment with a dedicated study room. Good food and friendly atmosphere.",
            address: {
                street: "College Road",
                area: "Eranholi",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670107"
            },
            location: { latitude: 11.7465, longitude: 75.4875 },
            owner: { name: "Mohammed Ali", phone: "9847345678", email: "ali@example.com" },
            pricing: { singleRoom: 5000, doubleSharing: 3500, tripleSharing: 2800, fourSharing: 2200 },
            gender: "male",
            totalRooms: 25,
            availableRooms: 12,
            amenities: ["WiFi", "Food", "Hot Water", "Study Room", "Parking", "Power Backup", "TV"],
            rules: ["No alcohol", "Study hours 7-9 PM", "Keep rooms clean", "Laundry on weekends"],
            images: ["https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800", "https://images.unsplash.com/photo-1486304873000-235643847519?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "500m", type: "college" },
                { name: "Local Market", distance: "1km", type: "market" },
                { name: "Restaurant Zone", distance: "800m", type: "restaurant" }
            ],
            distanceFromCollege: "500m",
            isVerified: true,
            averageRating: 3.8,
            addedBy: admin._id
        },
        {
            name: "Royal Residency PG",
            description: "Premium PG accommodation with AC rooms and modern facilities. Perfect for students who prefer comfort. Well-furnished rooms with all modern amenities including gym access.",
            address: {
                street: "NH 66, Mahe Road",
                area: "Mahe Junction",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670102"
            },
            location: { latitude: 11.7530, longitude: 75.4950 },
            owner: { name: "Suresh Nair", phone: "9847456789", email: "suresh@example.com" },
            pricing: { singleRoom: 8500, doubleSharing: 5500, tripleSharing: 4000, fourSharing: 3500 },
            gender: "unisex",
            totalRooms: 30,
            availableRooms: 10,
            amenities: ["WiFi", "Food", "Hot Water", "AC", "Gym", "Parking", "CCTV", "Security", "Fridge", "Laundry", "Power Backup", "Attached Bathroom"],
            rules: ["Separate floors for boys and girls", "No smoking inside", "Gym timing 6-8 AM & 5-7 PM"],
            images: ["https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800", "https://images.unsplash.com/photo-1586105251261-72a756497a11?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "4km", type: "college" },
                { name: "Thalassery Bus Stand", distance: "500m", type: "bus_stop" },
                { name: "District Hospital", distance: "1.5km", type: "hospital" },
                { name: "HDFC ATM", distance: "200m", type: "atm" }
            ],
            distanceFromCollege: "4km",
            isVerified: true,
            averageRating: 4.7,
            addedBy: admin._id
        },
        {
            name: "Malabar Home Stay PG",
            description: "Homely PG with authentic Kerala food. Run by a retired teacher couple. Very safe and clean environment. Close to the college with bus connectivity.",
            address: {
                street: "Temple Road",
                area: "Kodiyeri",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670104"
            },
            location: { latitude: 11.7495, longitude: 75.4860 },
            owner: { name: "Gopalan Master", phone: "9847567890", email: "gopalan@example.com" },
            pricing: { singleRoom: 5500, doubleSharing: 3800, tripleSharing: 3000, fourSharing: 2500 },
            gender: "male",
            totalRooms: 10,
            availableRooms: 3,
            amenities: ["WiFi", "Food", "Hot Water", "Cleaning", "Power Backup"],
            rules: ["Veg and Non-veg food available", "Study-friendly environment", "No late night entry after 10:30 PM"],
            images: ["https://images.unsplash.com/photo-1598928506311-c55ez361b957?w=800", "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "1.5km", type: "college" },
                { name: "Kodiyeri Bus Stop", distance: "300m", type: "bus_stop" }
            ],
            distanceFromCollege: "1.5km",
            isVerified: true,
            averageRating: 4.0,
            addedBy: admin._id
        },
        {
            name: "New Horizon Girls PG",
            description: "Safe and secure PG exclusively for girl students. 24/7 security with CCTV surveillance. Warden available round the clock. Nutritious meals served three times a day.",
            address: {
                street: "Court Road",
                area: "Thalassery Central",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670101"
            },
            location: { latitude: 11.7505, longitude: 75.4935 },
            owner: { name: "Priya Menon", phone: "9847678901", email: "priya@example.com" },
            pricing: { singleRoom: 7500, doubleSharing: 5000, tripleSharing: 4000, fourSharing: 0 },
            gender: "female",
            totalRooms: 18,
            availableRooms: 6,
            amenities: ["WiFi", "Food", "Hot Water", "AC", "CCTV", "Security", "Washing Machine", "Attached Bathroom", "Study Room", "TV"],
            rules: ["Strictly no male visitors", "Gate closes at 9 PM", "Warden permission for outings", "Monthly parent contact"],
            images: ["https://images.unsplash.com/photo-1573599852326-2d4da0bbe613?w=800", "https://images.unsplash.com/photo-1609766857041-ed402ea8069a?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "3km", type: "college" },
                { name: "Thalassery Railway Station", distance: "800m", type: "railway" },
                { name: "Thalassery Co-op Hospital", distance: "500m", type: "hospital" },
                { name: "SBI Branch", distance: "200m", type: "atm" }
            ],
            distanceFromCollege: "3km",
            isVerified: true,
            averageRating: 4.6,
            addedBy: admin._id
        },
        {
            name: "Tech Park PG",
            description: "Modern PG with high-speed internet perfect for tech-savvy students. Each room has a study desk and good lighting. Common area with projector for group studies.",
            address: {
                street: "Bypass Road",
                area: "Pappinisseri",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670561"
            },
            location: { latitude: 11.7550, longitude: 75.5000 },
            owner: { name: "Arun Krishnan", phone: "9847789012", email: "arun@example.com" },
            pricing: { singleRoom: 6500, doubleSharing: 4200, tripleSharing: 3200, fourSharing: 2800 },
            gender: "male",
            totalRooms: 22,
            availableRooms: 9,
            amenities: ["WiFi", "Food", "Hot Water", "Study Room", "Parking", "Power Backup", "Laundry", "TV", "Fridge"],
            rules: ["High-speed WiFi for academic use", "Generator backup available", "No damage to property"],
            images: ["https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=800", "https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "5km", type: "college" },
                { name: "Pappinisseri Bus Stop", distance: "200m", type: "bus_stop" },
                { name: "Food Court", distance: "500m", type: "restaurant" }
            ],
            distanceFromCollege: "5km",
            isVerified: false,
            averageRating: 3.5,
            addedBy: admin._id
        },
        {
            name: "Campus View PG",
            description: "The closest PG to Engineering College Thalassery. Just 100 meters from the campus gate. Basic but clean accommodation with affordable pricing.",
            address: {
                street: "College Campus Road",
                area: "Palayad",
                city: "Thalassery",
                district: "Kannur",
                state: "Kerala",
                pincode: "670107"
            },
            location: { latitude: 11.7475, longitude: 75.4885 },
            owner: { name: "Sudheer Mohan", phone: "9847890123", email: "sudheer@example.com" },
            pricing: { singleRoom: 4500, doubleSharing: 3000, tripleSharing: 2500, fourSharing: 2000 },
            gender: "male",
            totalRooms: 15,
            availableRooms: 2,
            amenities: ["WiFi", "Hot Water", "Parking", "Power Backup"],
            rules: ["Self-cooking allowed", "Maintain silence during study hours", "Weekly room inspection"],
            images: ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800", "https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?w=800"],
            nearbyPlaces: [
                { name: "Govt. Engineering College", distance: "100m", type: "college" },
                { name: "College Canteen", distance: "150m", type: "restaurant" }
            ],
            distanceFromCollege: "100m",
            isVerified: true,
            averageRating: 3.9,
            addedBy: admin._id
        }
    ];

    await PG.insertMany(samplePGs);
    console.log(`🏠 ${samplePGs.length} PGs added`);

    console.log(`
    ✅ Seed data created successfully!
    
    📧 Admin Login:
       Email: admin@pgfinder.com
       Password: admin123

    📧 Student Login:
       Email: student@test.com
       Password: student123
    `);

    process.exit();
};

seedData().catch(err => {
    console.error(err);
    process.exit(1);
});