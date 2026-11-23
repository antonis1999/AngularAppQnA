using Microsoft.EntityFrameworkCore;

namespace AngularAppQnA.Server.Models
{
    [Keyless]
    public class GetEmployeeGroupsResult
    {
        public string Subpart { get; set; } = string.Empty;
        public string Descr { get; set; } = string.Empty;
        public int EmployeesCount { get; set; }
    }
}