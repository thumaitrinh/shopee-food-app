"use client";
import { useState, useEffect } from "react";
import { auth, db } from "./firebase";
import { 
  signOut, onAuthStateChanged, User, 
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, updateProfile 
} from "firebase/auth";
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, where, orderBy } from "firebase/firestore";

export default function Home() {
  // --- 1. QUẢN LÝ TRẠNG THÁI (STATES) ---
  const [user, setUser] = useState<User | null>(null);
  const [dishes, setDishes] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [view, setView] = useState<"menu" | "orders">("menu");
  
  // Auth & Checkout States
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [authData, setAuthData] = useState({ email: "", password: "", name: "" });
  const [customerInfo, setCustomerInfo] = useState({ phone: "", address: "", payment: "Thanh toán khi nhận hàng" });
// Dán vào khoảng dòng 23
  const [filterDate, setFilterDate] = useState(""); 
  const [filterStatus, setFilterStatus] = useState("Tất cả");
  const ADMIN_EMAIL = "milanthu05@gmail.com";

  // --- 2. LOGIC HỆ THỐNG ---
  useEffect(() => {
    onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u && u.emailVerified) fetchOrders(u.email || "");
    });
    fetchDishes();
  }, []);

  const fetchDishes = async () => {
    const snap = await getDocs(collection(db, "dishes"));
    setDishes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  const fetchOrders = async (email: string) => {
    // Admin xem tất cả, Khách xem đơn của mình
    const q = email === ADMIN_EMAIL 
      ? query(collection(db, "orders"), orderBy("createdAt", "desc"))
      : query(collection(db, "orders"), where("customerEmail", "==", email));
    const snap = await getDocs(q);
    setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  };

  // --- 3. CHỨC NĂNG XÁC THỰC (AUTH) ---
  const handleAuth = async () => {
    try {
      if (isSignUp) {
        const res = await createUserWithEmailAndPassword(auth, authData.email, authData.password);
        await updateProfile(res.user, { displayName: authData.name });
        await sendEmailVerification(res.user);
        alert("Kiểm tra Email và bấm link xác nhận để kích hoạt tài khoản!");
        await signOut(auth);
      } else {
        const res = await signInWithEmailAndPassword(auth, authData.email, authData.password);
        if (!res.user.emailVerified) {
          alert("Tài khoản chưa xác minh Email!");
          await signOut(auth);
          return;
        }
      }
      setShowAuthModal(false);
    } catch (e: any) { alert("Lỗi: " + e.message); }
  };

  // --- 4. CHỨC NĂNG ADMIN (THÊM/SỬA/XÓA) ---
  const manageDish = async (type: "add" | "status" | "delete", id?: string, currentStatus?: string) => {
    if (type === "add") {
      const name = prompt("Tên món:"), price = prompt("Giá:"), image = prompt("Link ảnh:");
      if (name && price) await addDoc(collection(db, "dishes"), { name, price, image, status: "Còn món" });
    } else if (type === "status" && id) {
      await updateDoc(doc(db, "dishes", id), { status: currentStatus === "Còn món" ? "Hết món" : "Còn món" });
    } else if (type === "delete" && id && confirm("Xóa món này?")) {
      await deleteDoc(doc(db, "dishes", id));
    }
    fetchDishes();
  };

  // --- 5. CHỨC NĂNG ĐẶT HÀNG (KHÁCH) ---
  const handleCheckout = async () => {
    if (!user) return alert("Vui lòng đăng nhập!");
    if (!customerInfo.phone || !customerInfo.address) return alert("Thiếu SĐT hoặc Địa chỉ!");

    await addDoc(collection(db, "orders"), {
      customerEmail: user.email,
      items: cart,
      total: cart.reduce((s, i) => s + Number(i.price), 0),
      address: customerInfo.address,
      phone: customerInfo.phone,
      payment: customerInfo.payment,
      status: "Chờ ship ⏳",
      createdAt: new Date().toISOString()
    });
    alert("Đặt đơn thành công! Theo dõi tại tab Đơn hàng.");
    setCart([]);
    fetchOrders(user.email || "");
  };

  // --- 6. GIAO DIỆN CHÍNH (JSX) ---
  return (
    <div style={{ backgroundColor: "#121821", minHeight: "100vh", color: "#fff", fontFamily: "sans-serif" }}>
      {/* Navbar */}
      <nav style={{ display: "flex", justifyContent: "space-between", padding: "20px 40px", backgroundColor: "#1c2431", alignItems: "center" }}>
        <h2 style={{ color: "#e67e22", margin: 0 }}>ShopeeFood {user?.email === ADMIN_EMAIL ? "ADMIN" : ""} 🚀</h2>
        <div style={{ display: "flex", gap: "20px" }}>
          <button onClick={() => setView("menu")} style={navBtn}>Thực đơn</button>
          <button onClick={() => setView("orders")} style={navBtn}>Đơn hàng</button>
          {user ? (
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: "#e67e22" }}>{user.displayName || user.email}</span>
              <button onClick={() => signOut(auth)} style={navBtn}>Thoát</button>
            </div>
          ) : (
            <button onClick={() => setShowAuthModal(true)} style={orangeBtn}>Đăng nhập</button>
          )}
        </div>
      </nav>

      {/* Nội dung chính */}
      <div style={{ padding: "40px" }}>
        {view === "menu" ? (
          <>
            {user?.email === ADMIN_EMAIL && (
              <button onClick={() => manageDish("add")} style={{ ...orangeBtn, marginBottom: "20px" }}>+ Thêm món mới</button>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "25px" }}>
              {dishes.map(dish => (
                <div key={dish.id} style={cardStyle}>
                  <img src={dish.image} style={imgStyle} alt={dish.name} />
                  <h3>{dish.name}</h3>
                  <p style={{ color: "#e67e22", fontWeight: "bold" }}>{dish.price} VNĐ</p>
                  {user?.email === ADMIN_EMAIL ? (
                    <div style={{ display: "flex", gap: "5px", justifyContent: "center" }}>
                      <button onClick={() => manageDish("status", dish.id, dish.status)} style={editBtn}>{dish.status}</button>
                      <button onClick={() => manageDish("delete", dish.id)} style={{ ...editBtn, backgroundColor: "#d63031" }}>Xóa</button>
                    </div>
                  ) : (
                    <button disabled={dish.status === "Hết món"} onClick={() => setCart([...cart, dish])} style={{ ...orangeBtn, width: "100%", opacity: dish.status === "Hết món" ? 0.5 : 1 }}>
                      {dish.status === "Hết món" ? "Tạm hết" : "Chọn mua 🛒"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        ) : (
          /* Theo dõi đơn hàng */
          <div>
            <h2>{user?.email === ADMIN_EMAIL ? "Quản lý đơn hệ thống" : "Đơn hàng của bạn"}</h2>
            {orders.map(o => (
              <div key={o.id} style={orderStyle}>
                <p><b>Trạng thái:</b> <span style={{ color: "#f39c12" }}>{o.status}</span> | <b>PTTT:</b> {o.payment}</p>
                <p><b>Địa chỉ:</b> {o.address} | <b>SĐT:</b> {o.phone}</p>
                {user?.email === ADMIN_EMAIL && o.status === "Chờ ship ⏳" && (
                  <button onClick={async () => { await updateDoc(doc(db, "orders", o.id), { status: "Đã ship 🛵" }); fetchOrders(ADMIN_EMAIL); }} style={statusBtn}>Xác nhận Giao hàng</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Giỏ hàng & Thanh toán (Khách) */}
      {cart.length > 0 && user?.email !== ADMIN_EMAIL && view === "menu" && (
        <div style={cartBox}>
          <h4>Thanh toán đơn hàng</h4>
          <input placeholder="Số điện thoại" style={inputStyle} onChange={e => setCustomerInfo({ ...customerInfo, phone: e.target.value })} />
          <input placeholder="Địa chỉ nhận hàng" style={inputStyle} onChange={e => setCustomerInfo({ ...customerInfo, address: e.target.value })} />
          <select style={inputStyle} onChange={e => setCustomerInfo({ ...customerInfo, payment: e.target.value })}>
            <option value="Thanh toán khi nhận hàng">Thanh toán khi nhận hàng (COD)</option>
            <option value="Quét mã QR">Quét mã QR</option>
            <option value="Thanh toán qua thẻ">Thanh toán qua thẻ</option>
          </select>
          <button onClick={handleCheckout} style={{ ...orangeBtn, width: "100%", marginTop: "10px" }}>Xác nhận đặt đơn 🚀</button>
        </div>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3>{isSignUp ? "Đăng ký" : "Đăng nhập"}</h3>
            {isSignUp && <input placeholder="Tên" style={inputStyle} onChange={e => setAuthData({ ...authData, name: e.target.value })} />}
            <input placeholder="Email" style={inputStyle} onChange={e => setAuthData({ ...authData, email: e.target.value })} />
            <input type="password" placeholder="Mật khẩu" style={inputStyle} onChange={e => setAuthData({ ...authData, password: e.target.value })} />
            <button onClick={handleAuth} style={{ ...orangeBtn, width: "100%" }}>Xác nhận</button>
            <p onClick={() => setIsSignUp(!isSignUp)} style={{ fontSize: "12px", cursor: "pointer", marginTop: "10px", textDecoration: "underline" }}>{isSignUp ? "Đã có nick? Đăng nhập" : "Chưa có nick? Đăng ký"}</p>
            <button onClick={() => setShowAuthModal(false)} style={{ background: "none", border: "none", color: "#888", marginTop: "10px" }}>Đóng</button>
          </div>
        </div>
      )}
{/* GIỎ HÀNG HIỂN THỊ DANH SÁCH & TỔNG TIỀN */}
      {cart.length > 0 && user?.email !== "milanhtu05@gmail.com" && view === "menu" && (
        <div style={cartBox}>
          <h4 style={{ margin: "0 0 10px 0", color: "#e67e22" }}>Giỏ hàng của bạn</h4>

          {cart.map((item, index) => (
  <div key={index} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "8px", alignItems: "center" }}>
    <span>{item.name}</span>
    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
      <span style={{ color: "#e67e22" }}>{Number(item.price).toLocaleString()}đ</span>
      
      {/* NÚT XÓA MÓN */}
      <button 
        onClick={() => {
          const newCart = [...cart]; // Sao chép giỏ hàng
          newCart.splice(index, 1);  // Xóa món tại vị trí index
          setCart(newCart);          // Cập nhật lại trạng thái giỏ hàng
        }}
        style={{ background: "none", border: "none", color: "#d63031", cursor: "pointer", fontWeight: "bold", fontSize: "14px" }}
      >
        ✕
      </button>
    </div>
  </div>
))}

          {/* Tính tổng cộng */}
          <div style={{ borderTop: "1px solid #333", paddingTop: "10px", marginBottom: "15px", display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
            <span>Tổng cộng:</span>
            <span style={{ color: "#e67e22" }}>
              {cart.reduce((s, i) => s + Number(i.price), 0).toLocaleString()} VNĐ
            </span>
          </div>

          <input placeholder="Số điện thoại" style={inputStyle} onChange={e => setCustomerInfo({ ...customerInfo, phone: e.target.value })} />
          <input placeholder="Địa chỉ" style={inputStyle} onChange={e => setCustomerInfo({ ...customerInfo, address: e.target.value })} />
          
          <select style={inputStyle} onChange={e => setCustomerInfo({ ...customerInfo, payment: e.target.value })}>
            <option value="Thanh toán khi nhận hàng">Thanh toán khi nhận hàng (COD)</option>
            <option value="Quét mã QR">Quét mã QR</option>
          </select>
          
          <button onClick={handleCheckout} style={{ ...orangeBtn, width: "100%", marginTop: "10px" }}>
            Xác nhận đặt đơn 🚀
          </button>
        </div>
      )}
      
  </div>
  );
}
// --- CSS STYLES ---
const navBtn = { background: "none", border: "none", color: "#fff", cursor: "pointer" };
const orangeBtn = { backgroundColor: "#e67e22", color: "#fff", border: "none", padding: "10px 20px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold" as "bold" };
const cardStyle = { backgroundColor: "#1c2431", padding: "15px", borderRadius: "15px", textAlign: "center" as "center", border: "1px solid #2d3436" };
const imgStyle = { width: "100%", height: "180px", objectFit: "cover" as "cover", borderRadius: "10px" };
const editBtn = { padding: "5px", fontSize: "11px", backgroundColor: "#0984e3", color: "#fff", border: "none", borderRadius: "3px", cursor: "pointer" };
const statusBtn = { padding: "8px", backgroundColor: "#00b894", color: "#fff", border: "none", borderRadius: "5px", cursor: "pointer" };
const inputStyle = { width: "100%", padding: "10px", marginBottom: "10px", backgroundColor: "#333", color: "#fff", border: "none", borderRadius: "5px", boxSizing: "border-box" as "border-box" };
const modalOverlay = { position: "fixed" as "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.8)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 100 };
const modalBox = { backgroundColor: "#1c2431", padding: "30px", borderRadius: "10px", width: "300px", textAlign: "center" as "center" };
const cartBox = { position: "fixed" as "fixed", bottom: "20px", right: "20px", backgroundColor: "#1c2431", padding: "20px", borderRadius: "15px", border: "1px solid #e67e22", width: "300px" };
const orderStyle = { backgroundColor: "#1c2431", padding: "15px", borderRadius: "10px", marginBottom: "10px", borderLeft: "5px solid #e67e22" };