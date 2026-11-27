import React, { useState } from "react";
import {
  Button,
  Progress,
  Select,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  Pagination,
  Spinner,
  Input,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
} from "@heroui/react";
import { DashHeading } from "../../../components/dashboard-components/DashHeading";
import {
  Album,
  Ban,
  Calendar,
  ChartNoAxesColumn,
  ChartPie,
  Check,
  Clock,
  Download,
  Eye,
  Plus,
  SquarePen,
  Upload,
  Search,
  X,
} from "lucide-react";
import { useParams, useNavigate, Link, useNavigation } from "react-router-dom";
import { showMessage } from "../../../lib/toast.config";
import {
  useGetUserDetailsQuery,
  useGetUserEnrollmentsQuery,
  useGetUserInvoicesQuery,
  useGetEnrollmentDetailsQuery,
  useExportInvoicesToCsvMutation,
} from "../../../redux/api/user";
import { debounce } from "../../../lib/utils";

const UsersDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    isOpen: isOpenEnrollment,
    onOpen: onOpenEnrollment,
    onOpenChange: onOpenChangeEnrollment,
  } = useDisclosure();

  // Pagination states
  const [enrollmentPage, setEnrollmentPage] = useState(1);
  const [enrollmentLimit, setEnrollmentLimit] = useState(10);
  const [enrollmentSearch, setEnrollmentSearch] = useState("");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(null);
  const [invoicePage, setInvoicePage] = useState(1);
  const [invoiceLimit, setInvoiceLimit] = useState(10);
  const [invoiceStatus, setInvoiceStatus] = useState("all");

  // Fetch user details
  const {
    data: userDetailsData,
    isLoading: isUserLoading,
    refetch,
  } = useGetUserDetailsQuery(id, {
    skip: !id,
  });
  console.log(
    "User Details Data:",
    userDetailsData?.user?.teacherData?.courses,
  ); // Debugging line
  const courses = userDetailsData?.user?.teacherData?.courses || [];
  // Fetch enrollments
  const { data: enrollmentsData, isLoading: isEnrollmentsLoading } =
    useGetUserEnrollmentsQuery(
      {
        id,
        page: enrollmentPage,
        limit: enrollmentLimit,
        search: enrollmentSearch,
      },
      { skip: !id },
    );

  // Fetch invoices
  const { data: invoicesData, isLoading: isInvoicesLoading } =
    useGetUserInvoicesQuery(
      { id, page: invoicePage, limit: invoiceLimit, status: invoiceStatus },
      { skip: !id },
    );

  // Fetch enrollment details
  const { data: enrollmentDetailsData, isLoading: isEnrollmentDetailsLoading } =
    useGetEnrollmentDetailsQuery(
      { id, enrollmentId: selectedEnrollmentId },
      { skip: !selectedEnrollmentId },
    );

  const enrolledcoursestudent =
    userDetailsData?.user?.teacherData?.enrolledStudent || [];
  // console.log(userDetailsData?.user?.teacherData?.enrolledStudent ,"enrolledcoursestudent")
  const enrolledStudents = enrolledcoursestudent.flatMap((course) =>
    (course.students || []).map((student) => ({
      ...student,
      courseName: course.courseName,
      courseType: course.type,
      courseStatus: course.status,
    })),
  );
  // Export invoices mutation
  const [exportInvoices] = useExportInvoicesToCsvMutation();

  const user = userDetailsData?.user;
  const enrollments = enrollmentsData?.enrollments || [];
  const invoices = invoicesData?.invoices || [];
  const enrollmentDetails = enrollmentDetailsData?.enrollment;

  const filters = [
    { key: "all", label: "All" },
    { key: "paid", label: "Paid" },
    { key: "pending", label: "Pending" },
    { key: "failed", label: "Failed" },
    { key: "open", label: "Open" },
    { key: "void", label: "Void" },
  ];

  const handleSuspendAccount = () => {
    // TODO: Implement suspend functionality
    showMessage("Suspend account functionality coming soon");
  };

  const handleDownloadInvoice = (invoice) => {
    if (invoice.invoicePdf) {
      window.open(invoice.invoicePdf, "_blank");
    } else if (invoice.hostedInvoiceUrl) {
      window.open(invoice.hostedInvoiceUrl, "_blank");
    } else {
      showMessage("Invoice not available");
    }
  };

  const handleExportToCsv = async () => {
    try {
      const blob = await exportInvoices(id).unwrap();
      const csvBlob = new Blob([blob], { type: "text/csv" });
      const url = window.URL.createObjectURL(csvBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `payment_history_user_${id}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
      showMessage("Payment history exported successfully!", "success");
    } catch (error) {
      console.error("Export error:", error);
      showMessage("Failed to export payment history", "error");
    }
  };

  const handleViewEnrollmentDetail = (enrollmentId) => {
    setSelectedEnrollmentId(enrollmentId);
    onOpenEnrollment();
  };

  const getStatusColor = (status) => {
    const statusColors = {
      completed: "bg-[#95C4BE33] text-[#06574C]",
      in_progress: "bg-[#FBF4EC] text-[#D28E3D]",
      not_started: "bg-gray-100 text-gray-600",
      cancelled: "bg-[#FFCDD2] text-[#C62828]",
      paid: "bg-[#95C4BE33] text-[#06574C]",
      pending: "bg-[#FBF4EC] text-[#D28E3D]",
      failed: "bg-[#FFCDD2] text-[#C62828]",
      open: "bg-[#FBF4EC] text-[#D28E3D]",
      void: "bg-gray-100 text-gray-600",
    };
    return statusColors[status?.toLowerCase()] || "bg-gray-100 text-gray-600";
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600)
      return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400)
      return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800)
      return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return date.toLocaleDateString();
  };

  if (isUserLoading) {
    return (
      <div className="bg-white bg-linear-to-t from-[#F1C2AC]/50 to-[#95C4BE]/50 px-2 sm:px-5 pb-3 min-h-screen flex items-center justify-center">
        <Spinner color="success" size="lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white bg-linear-to-t from-[#F1C2AC]/50 to-[#95C4BE]/50 px-2 sm:px-5 pb-3 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-600">User not found</h1>
          <Button
            className="mt-4 bg-[#06574C] text-white"
            onPress={() => navigate("/admin/user-management")}
          >
            Back to Users
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white bg-linear-to-t from-[#F1C2AC]/50 to-[#95C4BE]/50 px-2 sm:px-5 pb-3">
      <DashHeading
        title={"Users Management"}
        desc={
          "Manage all users including students, teachers, and support staff"
        }
      />
      <div className="bg-white rounded-lg p-6">
        <div className="flex flex-col gap-3 md:flex-row md:justify-between md:items-center">
          <div>
            <div className="flex gap-4 items-center mb-3">
              <h1 className="text-3xl font-bold">
                {user?.firstName} {user?.lastName}
              </h1>
              <Button
                size="sm"
                className={`${user?.isActive ? "bg-[#95C4BE33] text-[#06574C]" : "bg-[#FBF4EC] text-[#D28E3D]"} text-xs`}
              >
                {user?.isActive ? "Active" : "Inactive"}
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex gap-1 text-[#666666] font-semibold">
                <Calendar size={20} color="#666666" />
                <span>Joined</span> :{" "}
                <h1>
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString()
                    : "N/A"}
                </h1>
              </div>
              <div className="flex gap-1 text-[#666666] font-semibold">
                <Clock size={20} color="#666666" />
                <span>Last Active</span> :{" "}
                <h1>{formatTimeAgo(user?.lastActive)}</h1>
              </div>
              <div className="flex gap-1 text-[#666666] font-semibold">
                <Album size={20} color="#666666" />
                <span>{user?.stats?.totalCourses || 0}</span>
                <h1>Courses Enrolled</h1>
              </div>
              <div className="flex gap-1 text-[#666666] font-semibold">
                <ChartNoAxesColumn size={20} color="#666666" />
                <span>{user?.stats?.attendanceRate || 0}%</span>
                <h1>Avg Attendance</h1>
              </div>
            </div>
          </div>
          <div className="md:self-center">
            <Button
              size="lg"
              radius="sm"
              startContent={<Ban color="#E8505B" />}
              className="bg-[#FFEAEC] text-[#E8505B] text-md"
              onPress={handleSuspendAccount}
            >
              Suspend Account
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 my-4 md:space-x-4 max-md:gap-4">
        <div className="grid col-span-12 md:col-span-4 bg-white rounded-lg px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-xl font-bold">Personal Details</h1>
            <Link to={`/admin/user-management/edit-user/${user.id}`}>
              {" "}
              <SquarePen size={22} color="#06574C" />
            </Link>
          </div>
          <div className="my-2">
            <h1 className="text-md text-[#333333]">Email Address</h1>
            <h1 className="text-lg text-[#333333] font-medium">
              {user?.email || "N/A"}
            </h1>
          </div>
          <div className="my-2">
            <h1 className="text-md text-[#333333]">Phone Number</h1>
            <h1 className="text-lg text-[#333333] font-medium">
              {user?.phoneNumber || "N/A"}
            </h1>
          </div>
          <div className="my-2">
            <h1 className="text-md text-[#333333]">Location</h1>
            <h1 className="text-lg text-[#333333] font-medium">
              {user?.city && user?.country
                ? `${user.city}, ${user.country}`
                : user?.city || user?.country || "N/A"}
            </h1>
          </div>
          <div className="my-2">
            <h1 className="text-md text-[#333333]">Role</h1>
            <h1 className="text-lg text-[#333333] font-medium capitalize">
              {user?.role || "N/A"}
            </h1>
          </div>
        </div>
        <div className="grid col-span-12 md:col-span-4 bg-white rounded-lg px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-xl font-bold">Quick Statistics</h1>
          </div>
          <div className="my-2 flex gap-2 bg-[#95C4BE] items-center p-2 rounded-lg">
            <div className="h-12 w-12 rounded-full bg-white shadow-[5px_6px_16.2px_0px_#0000001C] items-center flex justify-center">
              <Album size={22} color="#06574C" />
            </div>
            <div>
              <h1>Total Courses</h1>
              <h1 className="font-semibold">
                {user?.stats?.totalCourses || 0}
              </h1>
            </div>
          </div>
          <div className="my-2 flex gap-2 bg-[#EBD4C982] items-center p-2 rounded-lg">
            <div className="h-12 w-12 rounded-full bg-white shadow-[5px_6px_16.2px_0px_#0000001C] items-center flex justify-center">
              <Check size={22} color="#06574C" />
            </div>
            <div>
              <h1>Completed</h1>
              <h1 className="font-semibold">
                {user?.stats?.completedCourses || 0}
              </h1>
            </div>
          </div>
          <div className="my-2 flex gap-2 bg-[#95C4BE] items-center p-2 rounded-lg">
            <div className="h-12 w-12 rounded-full bg-white shadow-[5px_6px_16.2px_0px_#0000001C] items-center flex justify-center">
              <ChartPie size={22} color="#06574C" />
            </div>
            <div>
              <h1>In Progress</h1>
              <h1 className="font-semibold">
                {user?.stats?.inProgressCourses || 0}
              </h1>
            </div>
          </div>
          <div className="my-2 flex gap-2 bg-[#EBD4C982] items-center p-2 rounded-lg">
            <div className="h-12 w-12 rounded-full bg-white shadow-[5px_6px_16.2px_0px_#0000001C] items-center flex justify-center">
              <ChartNoAxesColumn size={22} color="#06574C" />
            </div>
            <div>
              <h1>Attendance Rate</h1>
              <h1 className="font-semibold">
                {user?.stats?.attendanceRate || 0}%
              </h1>
            </div>
          </div>
        </div>
        <div className="grid col-span-12 md:col-span-4 bg-white rounded-lg px-4 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-xl font-bold">Recent Activity</h1>
          </div>
          {isUserLoading ? (
            <div className="flex justify-center py-8">
              <Spinner size="sm" color="success" />
            </div>
          ) : user?.recentActivity?.length > 0 ? (
            user.recentActivity.map((item, index) => (
              <div key={index} className="my-2 flex gap-2 items-start">
                <div
                  className={`h-2 w-2 rounded-full mt-2`}
                  style={{ backgroundColor: item.bg }}
                />
                <div>
                  <h1>{item.title}</h1>
                  <h1 className="text-sm text-[#666666]">{item.desc}</h1>
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500 text-sm py-4">No recent activity</p>
          )}
        </div>
      </div>

      {/* Enrolled Courses Section */}

      {user.role === "student" && (
        <div className="bg-white p-3 my-4 rounded-lg">
          <div className="flex md:flex-row flex-col gap-2 md:justify-between md:items-center">
            <h1 className="text-3xl md:text-xl font-bold">Enrolled Courses</h1>
            <div className="flex gap-2 items-center">
              <Input
                size="sm"
                radius="sm"
                placeholder="Search courses..."
                startContent={<Search size={16} />}
                value={enrollmentSearch}
                onChange={(e) => {
                  debounce(() => {
                    setEnrollmentSearch(e.target.value);
                    setEnrollmentPage(1);
                  }, 500);
                }}
                className="w-64"
              />
            </div>
          </div>
          <div className="mt-3">
            {isEnrollmentsLoading ? (
              <div className="flex justify-center py-8">
                <Spinner color="success" />
              </div>
            ) : (
              <>
                <Table
                  aria-label="Enrolled courses table"
                  removeWrapper
                  classNames={{
                    base: "bg-white rounded-lg overflow-x-scroll no-scrollbar",
                    th: "font-bold p-4 text-md text-[#333333] capitalize tracking-widest bg-[#EBD4C936]",
                    td: "py-3",
                    tr: "border-b border-default-200 cursor-pointer ",
                  }}
                >
                  <TableHeader>
                    <TableColumn>Course Name</TableColumn>
                    <TableColumn>Attendance Rate</TableColumn>
                    <TableColumn>Teacher</TableColumn>
                    <TableColumn>Status</TableColumn>
                    <TableColumn>Enrolled Date</TableColumn>
                    <TableColumn>Action</TableColumn>
                  </TableHeader>

                  <TableBody
                    emptyContent={
                      <p className="text-center py-4">No enrollments found</p>
                    }
                  >
                    {enrollments.map((enrollment) => (
                      <TableRow key={enrollment.id}>
                        <TableCell className="px-4">
                          <div>
                            <div className="font-medium text-gray-900">
                              {enrollment.courseName || "Course"}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                              {enrollment.courseDescription || ""}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-row items-center gap-3">
                            <Progress
                              classNames={{ indicator: "bg-[#95C4BE]" }}
                              value={enrollment.attendanceRate || 0}
                              size="sm"
                            />
                            <div className="flex flex-col flex-nowrap whitespace-nowrap">
                              <h1 className="font-semibold text-sm">
                                {enrollment.attendanceRate || 0}%
                              </h1>
                              <span className="text-xs text-gray-500">
                                {enrollment.attendanceCount || 0}/
                                {enrollment.scheduleCount || 0} classes
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="">
                          <h1 className="font-semibold text-sm">
                            {enrollment.teacherName || "TBD"}
                          </h1>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            className={`${getStatusColor(enrollment.progressStatus)} w-30`}
                          >
                            {enrollment.progressStatus?.replace("_", " ") ||
                              "N/A"}
                          </Button>
                        </TableCell>
                        <TableCell>
                          {enrollment.enrolledAt
                            ? new Date(
                              enrollment.enrolledAt,
                            ).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                        <TableCell>
                          <Button
                            radius="sm"
                            className="bg-[#06574C] text-white"
                            startContent={<Eye size={18} color="white" />}
                            onPress={() =>
                              handleViewEnrollmentDetail(enrollment.id)
                            }
                          >
                            View Detail
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination for Enrollments */}
                {enrollmentsData?.meta?.totalPages > 1 && (
                  <div className="flex justify-between items-center mt-4">
                    <div className="text-sm text-gray-600">
                      Showing {(enrollmentPage - 1) * enrollmentLimit + 1} to{" "}
                      {Math.min(
                        enrollmentPage * enrollmentLimit,
                        enrollmentsData.meta.total,
                      )}{" "}
                      of {enrollmentsData.meta.total} enrollments
                    </div>
                    <Pagination
                      loop
                      showControls
                      classNames={{
                        cursor: "bg-[#06574C] text-white",
                      }}
                      page={enrollmentPage}
                      onChange={setEnrollmentPage}
                      total={enrollmentsData.meta.totalPages}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {user.role === "teacher" && (
        <div className="bg-white p-3 my-4 rounded-lg">
          <div className="flex md:flex-row flex-col gap-2 md:justify-between md:items-center">
            <h1 className="text-3xl md:text-xl font-bold">Assigned Courses</h1>
            {/* <div className="flex gap-2 items-center">
            <Input
              size="sm"
              radius="sm"
              placeholder="Search courses..."
              startContent={<Search size={16} />}
              value={enrollmentSearch}
              onChange={(e) => {
                debounce(() => {
                  setEnrollmentSearch(e.target.value);
                  setEnrollmentPage(1);
                }, 500);
              }}
              className="w-64"
            />
          </div> */}
          </div>
          <div className="mt-3">
            {isUserLoading ? (
              <div className="flex justify-center py-8">
                <Spinner color="success" />
              </div>
            ) : (
              <>
                <Table
                  aria-label="Enrolled courses table"
                  removeWrapper
                  classNames={{
                    base: "bg-white rounded-lg overflow-x-scroll no-scrollbar",
                    th: "font-bold p-4 text-md text-[#333333] capitalize tracking-widest bg-[#EBD4C936]",
                    td: "py-3",
                    tr: "border-b border-default-200 cursor-pointer last:border-b-0",
                  }}
                >
                  <TableHeader>
                    <TableColumn>Course Name</TableColumn>
                    <TableColumn>Enrolled Count</TableColumn>
                    <TableColumn>Course Type</TableColumn>
                    <TableColumn>Status</TableColumn>
                    <TableColumn>Created Date</TableColumn>
                    <TableColumn>Action</TableColumn>
                  </TableHeader>

                  <TableBody
                    emptyContent={
                      <p className="text-center py-4">No courses found</p>
                    }
                  >
                    {courses.map((course) => (
                      <TableRow key={course.id}>
                        <TableCell className="px-4">
                          <div>
                            <div className="font-medium text-gray-900">
                              {course.courseName || "Course"}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5 line-clamp-1 w-40">
                              {course.disc || ""}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-row items-center gap-3 text-center justify-center">
                            {course.enrollCount || 0}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            className={`${getStatusColor(course.type)} w-30`}
                          >
                            {course.type?.replace("_", " ") || "N/A"}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            className={`${getStatusColor(course.status)} w-30`}
                          >
                            {course.status?.replace("_", " ") || "N/A"}
                          </Button>
                        </TableCell>
                        <TableCell>
                          {course.createdAt
                            ? new Date(course.createdAt).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                        <TableCell>
                          <Button
                            radius="sm"
                            to={`/admin/courses-management/builder?tab=info&id=${course.id}`}
                            as={Link}
                            className="bg-[#06574C] text-white"
                            startContent={<Eye size={18} color="white" />}
                          >
                            View Detail
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {/* Pagination for Enrollments */}
                {enrollmentsData?.meta?.totalPages > 1 && (
                  <div className="flex justify-between items-center mt-4">
                    <div className="text-sm text-gray-600">
                      Showing {(enrollmentPage - 1) * enrollmentLimit + 1} to{" "}
                      {Math.min(
                        enrollmentPage * enrollmentLimit,
                        enrollmentsData.meta.total,
                      )}{" "}
                      of {enrollmentsData.meta.total} enrollments
                    </div>
                    <Pagination
                      loop
                      showControls
                      classNames={{
                        cursor: "bg-[#06574C] text-white",
                      }}
                      page={enrollmentPage}
                      onChange={setEnrollmentPage}
                      total={enrollmentsData.meta.totalPages}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {user.role === "teacher" && (
        <div className="bg-white p-3 my-4 rounded-lg">
          <div className="flex md:flex-row flex-col gap-2 md:justify-between md:items-center">
            <h1 className="text-3xl md:text-xl font-bold">
              Course Enrolled Student
            </h1>
          </div>
          <div className="mt-3">
            {isUserLoading ? (
              <div className="flex justify-center py-8">
                <Spinner color="success" />
              </div>
            ) : (
              <>
                <Table
                  aria-label="Enrolled courses table"
                  removeWrapper
                  classNames={{
                    base: "bg-white rounded-lg overflow-x-scroll no-scrollbar",
                    th: "font-bold p-4 text-md text-[#333333] capitalize tracking-widest bg-[#EBD4C936]",
                    td: "py-3",
                    tr: "border-b border-default-200 cursor-pointer last:border-b-0",
                  }}
                >
                  <TableHeader>
                    <TableColumn>Student Name</TableColumn>
                    <TableColumn>Email</TableColumn>
                    <TableColumn>Course Name</TableColumn>
                    <TableColumn>Course type</TableColumn>
                    <TableColumn>Payment Status</TableColumn>
                    <TableColumn>Progress</TableColumn>
                    <TableColumn>Enrolled Date</TableColumn>
                  </TableHeader>

                  <TableBody
                    emptyContent={
                      <p className="text-center py-4">No students found</p>
                    }
                  >
                    {enrolledStudents.map((student) => (
                      <TableRow key={`${student.courseName}-${student.id}`}>
                        <TableCell>
                          {student.firstName} {student.lastName}
                        </TableCell>

                        <TableCell>{student.email}</TableCell>

                        <TableCell >{student.courseName}</TableCell>
                        <TableCell >{student.type}</TableCell>
                        <TableCell >{student.status}</TableCell>

                        <TableCell>
                          <Button
                            size="sm"
                            className={getStatusColor(student.progressStatus)}
                          >
                            {student.progressStatus?.replace("_", " ")}
                          </Button>
                        </TableCell>

                        <TableCell>
                          {student.enrolledAt
                            ? new Date(student.enrolledAt).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </div>
        </div>
      )}

      {/* Payment History Section */}
      <div className="bg-white p-3 my-4 rounded-lg">
        <div className="flex md:flex-row flex-col gap-2 md:justify-between md:items-center">
          <h1 className="text-3xl md:text-xl font-bold">Payment History</h1>
          <div className="flex gap-3 items-center">
            <Select
              radius="sm"
              variant="bordered"
              color="success"
              size="md"
              className="text-[#06574C] w-40"
              placeholder="Filter by status"
              selectedKeys={[invoiceStatus]}
              onSelectionChange={(keys) => {
                const selectedKey = Array.from(keys)[0];
                setInvoiceStatus(selectedKey);
                setInvoicePage(1);
              }}
            >
              {filters.map((item) => (
                <SelectItem key={item.key}>{item.label}</SelectItem>
              ))}
            </Select>
            <Button
              size="md"
              radius="sm"
              className="bg-[#06574C] text-white"
              startContent={<Download size={20} />}
              onPress={handleExportToCsv}
            >
              Export to CSV
            </Button>
          </div>
        </div>
        <div className="mt-3">
          {isInvoicesLoading ? (
            <div className="flex justify-center py-8">
              <Spinner color="success" />
            </div>
          ) : (
            <>
              <Table
                aria-label="Payment history table"
                removeWrapper
                classNames={{
                  base: "bg-white rounded-lg overflow-x-scroll no-scrollbar",
                  th: "font-bold p-4 text-md text-[#333333] capitalize tracking-widest bg-[#EBD4C936] border-t border-default-200",
                  td: "py-3 truncate",
                  tr: "border-b border-default-200",
                }}
              >
                <TableHeader>
                  <TableColumn>Transaction ID</TableColumn>
                  <TableColumn>Course Name</TableColumn>
                  <TableColumn>Amount</TableColumn>
                  <TableColumn>Status</TableColumn>
                  <TableColumn>Payment Method</TableColumn>
                  <TableColumn>Date</TableColumn>
                  <TableColumn>Action</TableColumn>
                </TableHeader>

                <TableBody
                  emptyContent={
                    <p className="text-center py-4">No payment history found</p>
                  }
                >
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="px-4">
                        <div>
                          <div className="font-medium text-gray-900">
                            {invoice.transactionId}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <h1 className="font-semibold text-sm">
                          {invoice.courseName || "Course"}
                        </h1>
                        <h1 className="text-xs text-[#9A9A9A] line-clamp-2">
                          {invoice.courseDescription || ""}
                        </h1>
                      </TableCell>
                      <TableCell className="">
                        <h1 className="font-semibold text-sm">
                          {invoice.amount}
                        </h1>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          className={`${getStatusColor(invoice.status)} w-30`}
                        >
                          {invoice.status || "N/A"}
                        </Button>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 items-center">
                          <img
                            src="/icons/Visa.svg"
                            alt="Visa"
                            className="h-6"
                          />
                          {invoice.paymentMethodDisplay}
                        </div>
                      </TableCell>
                      <TableCell>{invoice.time}</TableCell>
                      <TableCell>
                        <Button
                          radius="sm"
                          className="bg-[#06574C] text-white"
                          startContent={<Download size={18} color="white" />}
                          onPress={() => handleDownloadInvoice(invoice)}
                        >
                          Download
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination and Total Revenue for Invoices */}
              {invoicesData?.meta?.totalPages > 1 && (
                <div className="flex justify-between items-center mt-4">
                  <div className="text-sm text-gray-600">
                    Showing {(invoicePage - 1) * invoiceLimit + 1} to{" "}
                    {Math.min(
                      invoicePage * invoiceLimit,
                      invoicesData.meta.total,
                    )}{" "}
                    of {invoicesData.meta.total} invoices
                  </div>
                  <Pagination
                    loop
                    showControls
                    classNames={{
                      cursor: "bg-[#06574C] text-white",
                    }}
                    page={invoicePage}
                    onChange={setInvoicePage}
                    total={invoicesData.meta.totalPages}
                  />
                </div>
              )}

              <div className="flex justify-between items-center mt-2 px-1">
                <div className="text-[#333333] text-sm">
                  <span>Total Revenue:</span>
                  <span className="font-semibold">
                    {invoicesData?.meta?.totalRevenue || "$0.00"}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-[#06574C] font-bold">
                    <Link to="/admin/payments">View all Transactions</Link>
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Enrollment Details Modal */}
      <Modal
        isOpen={isOpenEnrollment}
        onOpenChange={onOpenChangeEnrollment}
        size="2xl"
        classNames={{
          backdrop: "bg-black/50",
          base: "bg-white",
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold text-[#06574C]">
                  Enrollment Details
                </h2>
              </ModalHeader>
              <ModalBody>
                {isEnrollmentDetailsLoading ? (
                  <div className="flex justify-center py-8">
                    <Spinner color="success" />
                  </div>
                ) : enrollmentDetails ? (
                  <div className="space-y-4">
                    {/* Course Information */}
                    <div className="bg-[#EBD4C936] p-4 rounded-lg">
                      <h3 className="text-lg font-bold text-[#06574C] mb-2">
                        Course Information
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-gray-600">Course Name</p>
                          <p className="font-semibold">
                            {enrollmentDetails.courseName || "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">
                            Course Description
                          </p>
                          <p className="font-semibold">
                            {enrollmentDetails.courseDescription || "N/A"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Enrollment Information */}
                    <div className="bg-[#95C4BE33] p-4 rounded-lg">
                      <h3 className="text-lg font-bold text-[#06574C] mb-2">
                        Enrollment Information
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-sm text-gray-600">
                            Enrollment Date
                          </p>
                          <p className="font-semibold">
                            {enrollmentDetails.enrolledAt
                              ? new Date(
                                enrollmentDetails.enrolledAt,
                              ).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Status</p>
                          <Button
                            size="sm"
                            className={`${getStatusColor(enrollmentDetails.progressStatus)} w-fit`}
                          >
                            {enrollmentDetails.progressStatus?.replace(
                              "_",
                              " ",
                            ) || "N/A"}
                          </Button>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Teacher</p>
                          <p className="font-semibold">
                            {enrollmentDetails.teacherName || "TBD"}
                          </p>
                        </div>
                        {enrollmentDetails.completedAt && (
                          <div>
                            <p className="text-sm text-gray-600">
                              Completed At
                            </p>
                            <p className="font-semibold">
                              {new Date(
                                enrollmentDetails.completedAt,
                              ).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Attendance Information */}
                    <div className="bg-[#FBF4EC] p-4 rounded-lg">
                      <h3 className="text-lg font-bold text-[#D28E3D] mb-2">
                        Attendance Details
                      </h3>
                      <div className="grid grid-cols-3 gap-4 mb-3">
                        <div className="text-center">
                          <div className="text-3xl font-bold text-[#06574C]">
                            {enrollmentDetails.attendanceCount || 0}
                          </div>
                          <p className="text-sm text-gray-600">
                            Classes Attended
                          </p>
                        </div>
                        <div className="text-center">
                          <div className="text-3xl font-bold text-[#06574C]">
                            {enrollmentDetails.scheduleCount || 0}
                          </div>
                          <p className="text-sm text-gray-600">Total Classes</p>
                        </div>
                        <div className="text-center">
                          <div className="text-3xl font-bold text-[#06574C]">
                            {enrollmentDetails.attendanceRate || 0}%
                          </div>
                          <p className="text-sm text-gray-600">
                            Attendance Rate
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Progress
                          classNames={{ indicator: "bg-[#95C4BE]" }}
                          value={enrollmentDetails.attendanceRate || 0}
                          size="md"
                          className="flex-1"
                        />
                        <span className="font-semibold text-lg min-w-[60px] text-right">
                          {enrollmentDetails.attendanceRate || 0}%
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">
                    No enrollment details available
                  </p>
                )}
              </ModalBody>
              <ModalFooter>
                <Button
                  size="sm"
                  variant="light"
                  onPress={onClose}
                  startContent={<X size={16} />}
                >
                  Close
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
};

export default UsersDetails;
