using System.ComponentModel.DataAnnotations;

namespace AutoRickshawGarage.Api.Models;

public static class AppRoles
{
    public const string Admin = "Admin";
    public const string Manager = "Manager";
    public const string Accountant = "Accountant";

    public static readonly string[] All = { Admin, Manager, Accountant };

    public static bool IsValid(string? role) =>
        role != null && All.Contains(role, StringComparer.OrdinalIgnoreCase);

    public static string Normalize(string role) =>
        All.First(r => r.Equals(role, StringComparison.OrdinalIgnoreCase));
}

public class AppUser
{
    public int Id { get; set; }

    [Required, MaxLength(50)]
    public string Username { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Role { get; set; } = AppRoles.Accountant;

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}