// District list with thana options for major districts.
// Districts without a thana list fall back to a free-text thana field.
export const thanaMap: Record<string, string[]> = {
  Dhaka: ["Mirpur", "Uttara", "Dhanmondi", "Mohammadpur", "Gulshan", "Banani", "Badda", "Rampura", "Motijheel", "Jatrabari", "Savar", "Keraniganj", "Dohar", "Nawabganj", "Dhamrai"],
  Gazipur: ["Gazipur Sadar", "Tongi", "Kaliakair", "Kapasia", "Sreepur", "Kaliganj"],
  Narayanganj: ["Narayanganj Sadar", "Fatullah", "Siddhirganj", "Rupganj", "Sonargaon", "Araihazar", "Bandar"],
  Kishoreganj: ["Kishoreganj Sadar", "Bhairab", "Kuliarchar", "Bajitpur", "Katiadi", "Pakundia", "Hossainpur", "Karimganj", "Tarail", "Itna", "Mithamain", "Austagram", "Nikli"],
  Chattogram: ["Kotwali", "Pahartali", "Halishahar", "Patenga", "Hathazari", "Sitakunda", "Mirsharai", "Patiya", "Rangunia", "Boalkhali", "Anwara", "Sandwip"],
  Cumilla: ["Cumilla Sadar", "Daudkandi", "Chandina", "Muradnagar", "Debidwar", "Barura", "Laksam", "Chauddagram", "Homna", "Titas"],
  Khulna: ["Khulna Sadar", "Sonadanga", "Khalishpur", "Daulatpur", "Dumuria", "Batiaghata", "Paikgachha", "Koyra"],
  Rajshahi: ["Rajshahi Sadar", "Boalia", "Motihar", "Paba", "Godagari", "Tanore", "Bagha", "Charghat"],
  Sylhet: ["Sylhet Sadar", "Beanibazar", "Golapganj", "Balaganj", "Fenchuganj", "Gowainghat", "Jaintiapur", "Zakiganj"],
  Barishal: ["Barishal Sadar", "Bakerganj", "Babuganj", "Wazirpur", "Banaripara", "Gournadi", "Muladi", "Mehendiganj"],
  Rangpur: ["Rangpur Sadar", "Gangachara", "Kaunia", "Mithapukur", "Pirganj", "Badarganj", "Taraganj", "Pirgachha"],
  Mymensingh: ["Mymensingh Sadar", "Trishal", "Bhaluka", "Gafargaon", "Muktagachha", "Fulbaria", "Ishwarganj", "Nandail", "Gouripur", "Haluaghat"],
  "Cox's Bazar": ["Cox's Bazar Sadar", "Teknaf", "Ukhia", "Ramu", "Chakaria", "Pekua", "Maheshkhali", "Kutubdia"],
  Tangail: ["Tangail Sadar", "Mirzapur", "Kalihati", "Ghatail", "Gopalpur", "Bhuapur", "Delduar", "Nagarpur", "Basail", "Sakhipur"],
  Brahmanbaria: ["Brahmanbaria Sadar", "Ashuganj", "Sarail", "Kasba", "Akhaura", "Nabinagar", "Bancharampur", "Nasirnagar"],
  Narsingdi: ["Narsingdi Sadar", "Palash", "Shibpur", "Monohardi", "Raipura", "Belabo"],
  Jashore: ["Jashore Sadar", "Jhikargachha", "Sharsha", "Manirampur", "Keshabpur", "Chaugachha", "Bagherpara", "Abhaynagar"],
  Bogura: ["Bogura Sadar", "Sherpur", "Shibganj", "Dhunat", "Gabtali", "Kahaloo", "Sariakandi", "Sonatala"],
};

export const districts: string[] = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura", "Brahmanbaria", "Chandpur",
  "Chapai Nawabganj", "Chattogram", "Chuadanga", "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur",
  "Faridpur", "Feni", "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj", "Kurigram",
  "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur",
  "Moulvibazar", "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi",
  "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh", "Patuakhali",
  "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur", "Satkhira", "Shariatpur",
  "Sherpur", "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
];
