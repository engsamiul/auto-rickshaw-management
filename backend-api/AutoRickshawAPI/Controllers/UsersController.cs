using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using AutoRickshawGarage.Api.Data;
using AutoRickshawGarage.Api.Models;
using AutoRickshawGarage.Api.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutoRickshawGarage.Api.Controllers;

public record UserDto(int Id, string Username, string FullName, string Role, bool IsActive, DateTime CreatedAt);

public class CreateUserRequest
{
    [Required, MaxLength(50)] public string Username { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string FullName { get; set; } = string.Empty;
    [Required, MinLength(6)] public string Password { get; set; } = string.Empty;
    [Required] public string Role { get; set; } = AppRoles.Accountant;
    public bool IsActive { get; set; } = true;
}

public class UpdateUserRequest
{
    [Required, MaxLength(100)] public string FullName { get; set; } = string.Empty;
    [Required] public string Role { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    [MinLength(6)] public string? Password { get; set; } // optional: only set to reset password
}

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UsersController(AppDbContext db) => _db = db;

    private static UserDto ToDto(AppUser u) =>
        new(u.Id, u.Username, u.FullName, u.Role, u.IsActive, u.CreatedAt);

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetAll()
    {
        var users = await _db.Users
            .AsNoTracking()
            .OrderBy(u => u.Username)
            .Select(u => new UserDto(u.Id, u.Username, u.FullName, u.Role, u.IsActive, u.CreatedAt))
            .ToListAsync();
        return Ok(users);
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create([FromBody] CreateUserRequest req)
    {
        if (!AppRoles.IsValid(req.Role))
            return BadRequest(new { message = $"Role must be one of: {string.Join(", ", AppRoles.All)}." });

        var username = req.Username.Trim();
        if (await _db.Users.AnyAsync(u => u.Username == username))
            return Conflict(new { message = "Username already exists." });

        var user = new AppUser
        {
            Username = username,
            FullName = req.FullName.Trim(),
            PasswordHash = PasswordHelper.Hash(req.Password),
            Role = AppRoles.Normalize(req.Role),
            IsActive = req.IsActive,
            CreatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = user.Id }, ToDto(user));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserDto>> Update(int id, [FromBody] UpdateUserRequest req)
    {
        if (!AppRoles.IsValid(req.Role))
            return BadRequest(new { message = $"Role must be one of: {string.Join(", ", AppRoles.All)}." });

        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();

        var newRole = AppRoles.Normalize(req.Role);

        // Don't allow removing the last active Admin (by demoting or deactivating)
        var losesAdmin = user.Role == AppRoles.Admin && user.IsActive
                         && (newRole != AppRoles.Admin || !req.IsActive);
        if (losesAdmin && !await AnotherActiveAdminExists(id))
            return BadRequest(new { message = "At least one active Admin must remain." });

        user.FullName = req.FullName.Trim();
        user.Role = newRole;
        user.IsActive = req.IsActive;
        if (!string.IsNullOrEmpty(req.Password))
            user.PasswordHash = PasswordHelper.Hash(req.Password);

        await _db.SaveChangesAsync();
        return Ok(ToDto(user));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var currentId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (currentId == id.ToString())
            return BadRequest(new { message = "You cannot delete your own account." });

        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();

        if (user.Role == AppRoles.Admin && user.IsActive && !await AnotherActiveAdminExists(id))
            return BadRequest(new { message = "At least one active Admin must remain." });

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private Task<bool> AnotherActiveAdminExists(int excludingId) =>
        _db.Users.AnyAsync(u => u.Id != excludingId && u.Role == AppRoles.Admin && u.IsActive);
}