import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { toast } from "react-toastify";
import Navbar from "../../components/Navbar";

const roomTypeIcons = { general: "🛏️", private: "🚪", icu: "🏥", deluxe: "✨" };

// Patient khud bed book nahi karta: doctor room request bhejta hai aur bed coordinator bed deta hai.
// Ye page sirf rooms, rates aur khaali beds dikhata hai.
const BookRoom = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api
      .get("/rooms")
      .then((res) => alive && setRooms(res.data))
      .catch(() => toast.error("Failed to load rooms"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <div className="container mt-4">
        <h3 className="mb-2">Rooms &amp; Beds</h3>
        <div className="alert alert-info">
          Beds are allotted on your doctor's advice. Ask your doctor during your visit, they will send a room request
          and the hospital will assign you a bed. You can see and pay for allotted beds in{" "}
          <Link to="/patient/my-rooms">My Rooms</Link>.
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : rooms.length === 0 ? (
          <p className="text-muted">No rooms added yet.</p>
        ) : (
          <div className="row g-3">
            {rooms.map((room) => (
              <div className="col-md-4" key={room._id}>
                <div className="card shadow-sm p-3 h-100">
                  <div style={{ fontSize: "2rem" }}>{roomTypeIcons[room.roomType] || "🛏️"}</div>
                  <h5 className="mt-2">
                    Room {room.roomNumber} <span className="text-capitalize text-muted">({room.roomType})</span>
                  </h5>
                  <p className="mb-1">₹{room.pricePerDay} / day</p>
                  {room.description && <p className="text-muted small mb-2">{room.description}</p>}
                  <span className={`badge bg-${room.availableBeds > 0 ? "success" : "danger"} align-self-start`}>
                    {room.availableBeds > 0 ? `${room.availableBeds} of ${room.beds?.length || 0} beds free` : "Full"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default BookRoom;
