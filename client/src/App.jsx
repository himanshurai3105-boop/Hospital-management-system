import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import PatientDashboard from "./pages/patient/PatientDashboard";
import BookAppointment from "./pages/patient/BookAppointment";
import AppointmentHistory from "./pages/patient/AppointmentHistory";
import TodayAppointments from "./pages/doctor/TodayAppointments";
import AdminDashboard from "./pages/admin/AdminDashboard";

import ManageDoctors from "./pages/admin/ManageDoctors";
import ManagePatients from "./pages/admin/ManagePatients";
import ManageAppointments from "./pages/admin/ManageAppointments";
import Home from "./pages/Home";

import BookRoom from "./pages/patient/BookRoom";
import MyRoomBookings from "./pages/patient/MyRoomBookings";
import ManageRooms from "./pages/admin/ManageRooms";

import AddReport from "./pages/doctor/AddReport";
import MyReportsGiven from "./pages/doctor/MyReportsGiven";
import MyReports from "./pages/patient/MyReports";

import ManageMedicines from "./pages/admin/ManageMedicines";
import MyPatients from "./pages/doctor/MyPatients";
import PatientProfile from "./pages/doctor/PatientProfile";

import ManageEquipment from "./pages/admin/ManageEquipment";
import ScheduleCheckup from "./pages/doctor/ScheduleCheckup";
import DoctorMyCheckups from "./pages/doctor/MyCheckups";
import PatientMyCheckups from "./pages/patient/MyCheckups";

import GiveFeedback from "./pages/patient/GiveFeedback";
import MyFeedback from "./pages/patient/MyFeedback";

import Profile from "./pages/Profile";
import ReceiptView from "./pages/patient/ReceiptView";
import Payroll from "./pages/admin/Payroll";
import MySalary from "./pages/doctor/MySalary";

import ShiftSettings from "./pages/admin/ShiftSettings";
import MyShift from "./pages/doctor/MyShift";

import PatientFullRecord from "./pages/admin/PatientFullRecord";
import ManageReceptionists from "./pages/admin/ManageReceptionists";
import ReceptionistDashboard from "./pages/receptionist/ReceptionistDashboard";

import ManageStaff from "./pages/admin/ManageStaff";
import StaffDashboard from "./pages/staff/StaffDashboard";

import RequestRoom from "./pages/doctor/RequestRoom";
import MyRoomRequests from "./pages/doctor/MyRoomRequests";
import BedCoordinatorDashboard from "./pages/staff/BedCoordinatorDashboard";

import PharmacyDashboard from "./pages/staff/PharmacyDashboard";
import MedicineHistory from "./pages/patient/MedicineHistory";

import DoctorInsights from "./pages/admin/DoctorInsights";
import PatientHistory from "./pages/doctor/PatientHistory";
import MyQueue from "./pages/patient/MyQueue";

import EditReport from "./pages/doctor/EditReport";
import LabTests from "./pages/admin/LabTests";

import LabDashboard from "./pages/staff/LabDashboard";

import FaqPage from "./pages/FaqPage";
import ContactPage from "./pages/ContactPage";
import MyQueries from "./pages/MyQueries";
import QueriesInbox from "./pages/admin/QueriesInbox";
import FaqManager from "./pages/admin/FaqManager";

import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import MyLeave from "./pages/MyLeave";
import LeaveManager from "./pages/admin/LeaveManager";
import Refunds from "./pages/admin/Refunds";
import MyRefunds from "./pages/patient/MyRefunds";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route
            path="/patient/dashboard"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <PatientDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patient/book-appointment"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <BookAppointment />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patient/history"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <AppointmentHistory />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor/appointments"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <TodayAppointments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/doctors"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <ManageDoctors />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/patients"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <ManagePatients />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/appointments"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <ManageAppointments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patient/book-room"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <BookRoom />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patient/my-rooms"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <MyRoomBookings />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/rooms"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <ManageRooms />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor/add-report"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <AddReport />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor/reports"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <MyReportsGiven />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patient/reports"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <MyReports />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/medicines"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <ManageMedicines />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor/patients"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <MyPatients />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor/patients/:patientId"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <PatientProfile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/equipment"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <ManageEquipment />
              </ProtectedRoute>
            }
          />

           <Route
             path="/doctor/schedule-checkup"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <ScheduleCheckup />
               </ProtectedRoute>
              }
          />

          <Route
            path="/doctor/checkups"
            element={
               <ProtectedRoute allowedRoles={["doctor"]}>
                 <DoctorMyCheckups />
               </ProtectedRoute>
              }
          />

            <Route
              path="/patient/checkups"
              element={
                <ProtectedRoute allowedRoles={["patient"]}>
                  <PatientMyCheckups />
                </ProtectedRoute>
              }
            />

            <Route
                path="/patient/give-feedback"
                element={
                  <ProtectedRoute allowedRoles={["patient"]}>
                    <GiveFeedback />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/patient/my-feedback"
                element={
                  <ProtectedRoute allowedRoles={["patient"]}>
                    <MyFeedback />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                  path="/patient/receipt/:id"
                  element={
                    <ProtectedRoute allowedRoles={["patient"]}>
                      <ReceiptView />
                    </ProtectedRoute>
                  }
                />
                <Route
                    path="/admin/payroll"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <Payroll />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/doctor/salary"
                    element={
                      <ProtectedRoute allowedRoles={["doctor"]}>
                        <MySalary />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                path="/admin/shift-settings"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <ShiftSettings />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/doctor/my-shift"
                element={
                  <ProtectedRoute allowedRoles={["doctor"]}>
                    <MyShift />
                  </ProtectedRoute>
                }
              />

              <Route
              path="/admin/patients/:id/record"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <PatientFullRecord />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/receptionists"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <ManageReceptionists />
                </ProtectedRoute>
              }
            />

            <Route
              path="/receptionist/dashboard"
              element={
                <ProtectedRoute allowedRoles={["receptionist"]}>
                  <ReceptionistDashboard />
                </ProtectedRoute>
              }
            />

                <Route
                      path="/admin/staff"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <ManageStaff />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/staff/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={["staff"]}>
                          <StaffDashboard />
                        </ProtectedRoute>
                      }
                    />

                 <Route
                    path="/doctor/request-room"
                    element={
                      <ProtectedRoute allowedRoles={["doctor"]}>
                        <RequestRoom />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/doctor/my-room-requests"
                    element={
                      <ProtectedRoute allowedRoles={["doctor"]}>
                        <MyRoomRequests />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/staff/bed-coordinator"
                    element={
                      <ProtectedRoute allowedRoles={["staff"]} allowedStaffTypes={["bed_coordinator"]}>
                        <BedCoordinatorDashboard />
                      </ProtectedRoute>
                    }
                  />

                <Route
                  path="/staff/pharmacy"
                  element={
                    <ProtectedRoute allowedRoles={["staff"]} allowedStaffTypes={["pharmacist"]}>
                      <PharmacyDashboard />
                    </ProtectedRoute>
                  }
                />

                  <Route
                    path="/patient/medicine-history"
                    element={
                      <ProtectedRoute allowedRoles={["patient"]}>
                        <MedicineHistory />
                      </ProtectedRoute>
                    }
                  />


                  <Route
                    path="/admin/doctor-insights"
                    element={<ProtectedRoute allowedRoles={["admin"]}><DoctorInsights /></ProtectedRoute>}
                  />
                  <Route
                    path="/doctor/patient-history"
                    element={<ProtectedRoute allowedRoles={["doctor"]}><PatientHistory /></ProtectedRoute>}
                  />
                  <Route
                    path="/patient/my-queue"
                    element={
                      <ProtectedRoute allowedRoles={["patient"]}>
                        <MyQueue />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/doctor/reports/:reportId/edit"
                    element={<ProtectedRoute allowedRoles={["doctor"]}><EditReport /></ProtectedRoute>}
                  />
                  <Route
                    path="/admin/lab-tests"
                    element={<ProtectedRoute allowedRoles={["admin"]}><LabTests /></ProtectedRoute>}
                  />
                  <Route
                  path="/staff/lab"
                  element={
                    <ProtectedRoute allowedRoles={["staff"]} allowedStaffTypes={["lab_technician"]}>
                      <LabDashboard />
                    </ProtectedRoute>
                  }
                  />

                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/my-queries" element={<ProtectedRoute><MyQueries /></ProtectedRoute>} />
                  <Route
                    path="/admin/queries"
                    element={<ProtectedRoute allowedRoles={["admin"]}><QueriesInbox /></ProtectedRoute>}
                  />

                  <Route
                    path="/admin/faqs"
                    element={<ProtectedRoute allowedRoles={["admin"]}><FaqManager /></ProtectedRoute>}
                  />

                  <Route path="/forgot-password" element={<ForgotPassword />} />
                      <Route path="/reset-password/:token" element={<ResetPassword />} />
                      <Route path="/my-leave" element={<ProtectedRoute allowedRoles={["doctor", "receptionist", "staff"]}><MyLeave /></ProtectedRoute>} />
                      <Route path="/admin/leaves" element={<ProtectedRoute allowedRoles={["admin"]}><LeaveManager /></ProtectedRoute>} />
                      <Route path="/admin/refunds" element={<ProtectedRoute allowedRoles={["admin"]}><Refunds /></ProtectedRoute>} />
                      <Route path="/patient/refunds" element={<ProtectedRoute allowedRoles={["patient"]}><MyRefunds /></ProtectedRoute>} />
                    </Routes>
                    <ToastContainer position="top-right" autoClose={2000} />
                  </BrowserRouter>
                </AuthProvider>
              );
            }

            

export default App;