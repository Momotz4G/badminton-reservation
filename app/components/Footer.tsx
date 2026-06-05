export default function Footer() {
    return (
        <footer className="bg-gray-900 text-white py-16 mt-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="col-span-1 md:col-span-2">
                        <div className="flex items-center space-x-3 mb-4">
                            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                                <span className="text-2xl">🏸</span>
                            </div>
                            <span className="text-2xl font-bold">Badminton Arena</span>
                        </div>
                        <p className="text-white/80 mb-4">
                            Platform reservasi lapangan badminton terbaik dengan pembayaran QRIS yang mudah dan cepat.
                        </p>
                        <div className="flex space-x-4">
                            <a href="#" className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-lg flex items-center justify-center transition-colors">
                                <span>📱</span>
                            </a>
                            <a href="#" className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-lg flex items-center justify-center transition-colors">
                                <span>📧</span>
                            </a>
                            <a href="#" className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-lg flex items-center justify-center transition-colors">
                                <span>🌐</span>
                            </a>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold text-lg mb-4">Menu</h3>
                        <ul className="space-y-2">
                            <li><a href="/" className="text-white/80 hover:text-white transition-colors">Beranda</a></li>
                            <li><a href="/courts" className="text-white/80 hover:text-white transition-colors">Lapangan</a></li>
                            <li><a href="/reservation" className="text-white/80 hover:text-white transition-colors">Reservasi</a></li>
                            <li><a href="/terms" className="text-white/80 hover:text-white transition-colors">Syarat & Ketentuan</a></li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="font-bold text-lg mb-4">Hubungi Kami</h3>
                        <ul className="space-y-2 text-white/80">
                            <li>📍 Jakarta, Indonesia</li>
                            <li>📞 +62 812-3456-7890</li>
                            <li>✉️ info@badmintonarena.com</li>
                            <li className="pt-2 border-t border-white/20 mt-2">
                                <span className="block text-sm font-bold text-white mb-1">Jam Operasional:</span>
                                🕒 Setiap Hari (06:00 - 23:00)
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-white/20 mt-12 pt-8 text-center text-white/60">
                    <p>© 2024 Badminton Arena. All rights reserved.</p>
                </div>
            </div>
        </footer>
    )
}
