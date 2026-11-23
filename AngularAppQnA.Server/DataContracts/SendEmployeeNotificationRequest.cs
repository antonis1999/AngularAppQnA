namespace AngularAppQnA.Server.DataContracts
{
    public class SendEmployeeNotificationRequest
    {
        public List<int> EmployeeIds { get; set; } = new();

        public string Subject { get; set; } = "";

        public string Message { get; set; } = "";
    }
}