import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ScrollManager from "./components/ScrollManager";
import { AuthProvider } from "./context/AuthContext";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
const Signup = lazy(() => import("./pages/Signup"));
const PatientDashboard = lazy(() => import("./pages/patient/PatientDashboard"));
const BookAppointment = lazy(() => import("./pages/patient/BookAppointment"));
const AppointmentHistory = lazy(() => import("./pages/patient/AppointmentHistory"));
const TodayAppointments = lazy(() => import("./pages/doctor/TodayAppointments"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));

const ManageDoctors = lazy(() => import("./pages/admin/ManageDoctors"));
const ManagePatients = lazy(() => import("./pages/admin/ManagePatients"));
const ManageAppointments = lazy(() => import("./pages/admin/ManageAppointments"));
import Home from "./pages/Home";

const BookRoom = lazy(() => import("./pages/patient/BookRoom"));
const MyRoomBookings = lazy(() => import("./pages/patient/MyRoomBookings"));
const ManageRooms = lazy(() => import("./pages/admin/ManageRooms"));

const AddReport = lazy(() => import("./pages/doctor/AddReport"));
const MyReportsGiven = lazy(() => import("./pages/doctor/MyReportsGiven"));
const MyReports = lazy(() => import("./pages/patient/MyReports"));

const ManageMedicines = lazy(() => import("./pages/admin/ManageMedicines"));
const MyPatients = lazy(() => import("./pages/doctor/MyPatients"));
const PatientProfile = lazy(() => import("./pages/doctor/PatientProfile"));

const ManageEquipment = lazy(() => import("./pages/admin/ManageEquipment"));
const ScheduleCheckup = lazy(() => import("./pages/doctor/ScheduleCheckup"));
const DoctorMyCheckups = lazy(() => import("./pages/doctor/MyCheckups"));
const PatientMyCheckups = lazy(() => import("./pages/patient/MyCheckups"));

const GiveFeedback = lazy(() => import("./pages/patient/GiveFeedback"));
const MyFeedback = lazy(() => import("./pages/patient/MyFeedback"));

const Profile = lazy(() => import("./pages/Profile"));
const ReceiptView = lazy(() => import("./pages/patient/ReceiptView"));
const Payroll = lazy(() => import("./pages/admin/Payroll"));
const MySalary = lazy(() => import("./pages/doctor/MySalary"));

const ShiftSettings = lazy(() => import("./pages/admin/ShiftSettings"));
const MyShift = lazy(() => import("./pages/doctor/MyShift"));

const PatientFullRecord = lazy(() => import("./pages/admin/PatientFullRecord"));
const ManageReceptionists = lazy(() => import("./pages/admin/ManageReceptionists"));
const ReceptionistDashboard = lazy(() => import("./pages/receptionist/ReceptionistDashboard"));

const ManageStaff = lazy(() => import("./pages/admin/ManageStaff"));
const StaffDashboard = lazy(() => import("./pages/staff/StaffDashboard"));

const RequestRoom = lazy(() => import("./pages/doctor/RequestRoom"));
const MyRoomRequests = lazy(() => import("./pages/doctor/MyRoomRequests"));
const BedCoordinatorDashboard = lazy(() => import("./pages/staff/BedCoordinatorDashboard"));

const PharmacyDashboard = lazy(() => import("./pages/staff/PharmacyDashboard"));
const MedicineHistory = lazy(() => import("./pages/patient/MedicineHistory"));

const DoctorInsights = lazy(() => import("./pages/admin/DoctorInsights"));
const PatientHistory = lazy(() => import("./pages/doctor/PatientHistory"));
const MyQueue = lazy(() => import("./pages/patient/MyQueue"));

const EditReport = lazy(() => import("./pages/doctor/EditReport"));
const LabTests = lazy(() => import("./pages/admin/LabTests"));

const LabDashboard = lazy(() => import("./pages/staff/LabDashboard"));

const FaqPage = lazy(() => import("./pages/FaqPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const MyQueries = lazy(() => import("./pages/MyQueries"));
const QueriesInbox = lazy(() => import("./pages/admin/QueriesInbox"));
const FaqManager = lazy(() => import("./pages/admin/FaqManager"));

const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const MyLeave = lazy(() => import("./pages/MyLeave"));
const MyAttendance = lazy(() => import("./pages/MyAttendance"));
const AttendanceAdmin = lazy(() => import("./pages/admin/AttendanceAdmin"));
const LeaveManager = lazy(() => import("./pages/admin/LeaveManager"));
const Refunds = lazy(() => import("./pages/admin/Refunds"));
const MyRefunds = lazy(() => import("./pages/patient/MyRefunds"));
const VerifyPrescription = lazy(() => import("./pages/VerifyPrescription"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const DoctorsPage = lazy(() => import("./pages/DoctorsPage"));
const SpecialitiesPage = lazy(() => import("./pages/SpecialitiesPage"));
const RxTemplates = lazy(() => import("./pages/doctor/RxTemplates"));
const DoctorProfilePage = lazy(() => import("./pages/DoctorProfilePage"));
const HealthPackagesPage = lazy(() => import("./pages/HealthPackagesPage"));
const BookPackage = lazy(() => import("./pages/patient/BookPackage"));
const MyPackages = lazy(() => import("./pages/patient/MyPackages"));
const ManagePackages = lazy(() => import("./pages/admin/ManagePackages"));
const PackageBookings = lazy(() => import("./pages/staff/PackageBookings"));
const FamilyPage = lazy(() => import("./pages/patient/Family"));
const HealthRecords = lazy(() => import("./pages/patient/HealthRecords"));

// Page ki file aate tak (sirf pehli baar, phir browser cache se)
const PageLoader = () => (
  <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
    <div className="spinner-border text-primary" role="status" aria-label="Loading" />
  </div>
);
const Revenue = lazy(() => import("./pages/admin/Revenue"));
const QueueDisplay = lazy(() => import("./pages/QueueDisplay"));

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollManager />
        <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/doctors/:id" element={<DoctorProfilePage />} />
          <Route path="/health-packages" element={<HealthPackagesPage />} />
          <Route
            path="/health-packages/:id/book"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <BookPackage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/health-packages"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <MyPackages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/packages"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <ManagePackages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/checkups"
            element={
              <ProtectedRoute allowedRoles={["admin", "receptionist", "staff"]}>
                <PackageBookings />
              </ProtectedRoute>
            }
          />
          <Route path="/specialities" element={<SpecialitiesPage />} />
          <Route path="/queue-display" element={<QueueDisplay />} />
          <Route path="/verify/:code" element={<VerifyPrescription />} />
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
            path="/doctor/templates"
            element={
              <ProtectedRoute allowedRoles={["doctor"]}>
                <RxTemplates />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/family"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <FamilyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/patient/health-records"
            element={
              <ProtectedRoute allowedRoles={["patient"]}>
                <HealthRecords />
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
                    path="/reception/queries"
                    element={<ProtectedRoute allowedRoles={["receptionist"]}><QueriesInbox /></ProtectedRoute>}
                  />

                  <Route
                    path="/admin/faqs"
                    element={<ProtectedRoute allowedRoles={["admin"]}><FaqManager /></ProtectedRoute>}
                  />

                  <Route path="/forgot-password" element={<ForgotPassword />} />
                      <Route path="/reset-password/:token" element={<ResetPassword />} />
                      <Route path="/my-leave" element={<ProtectedRoute allowedRoles={["doctor", "receptionist", "staff"]}><MyLeave /></ProtectedRoute>} />
                      <Route path="/attendance" element={<ProtectedRoute allowedRoles={["doctor", "receptionist", "staff"]}><MyAttendance /></ProtectedRoute>} />
                      <Route path="/admin/attendance" element={<ProtectedRoute allowedRoles={["admin"]}><AttendanceAdmin /></ProtectedRoute>} />
                      <Route path="/admin/leaves" element={<ProtectedRoute allowedRoles={["admin"]}><LeaveManager /></ProtectedRoute>} />
                      <Route path="/admin/refunds" element={<ProtectedRoute allowedRoles={["admin"]}><Refunds /></ProtectedRoute>} />
                      <Route path="/admin/revenue" element={<ProtectedRoute allowedRoles={["admin"]}><Revenue /></ProtectedRoute>} />
                      <Route path="/patient/refunds" element={<ProtectedRoute allowedRoles={["patient"]}><MyRefunds /></ProtectedRoute>} />
                    </Routes>
                    </Suspense>
                    <ToastContainer position="top-right" autoClose={2000} />
                  </BrowserRouter>
                </AuthProvider>
              );
            }

            

export default App;